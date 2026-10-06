import {
  HttpStatus,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { foldSearchText, formatDateTimeTr } from '@kampus/shared';
import { AppException, AuditService, Paginated } from '../../common/index.js';
import type { Event, Prisma } from '../../generated/prisma/client.js';
import { ApprovalStatus, NotificationType } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CommunitiesService } from '../communities/communities.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { type EventAdminDto, eventAdminInclude, toEventAdminDto } from './dto/event-admin.dto.js';
import type { AdminListEventsQueryDto } from './dto/list-events-query.dto.js';
import { EventsErrorCode } from './events.errors.js';
import { eventNotFound, publishedWhere } from './events.service.js';

const REMINDER_INTERVAL_MS = 10 * 60 * 1000;
/** Başlamasına bu kadar kala katılımcılara hatırlatma gider */
const REMINDER_BEFORE_MS = 24 * 60 * 60 * 1000;

/**
 * Onay (SKS: admin ve moderatör) ve hatırlatmalar. Sahibi: Üye 3
 * Onaylanınca yöneticilere ve topluluğu takip edenlere, reddedilince yöneticilere bildirim gider.
 * Her sunucu 10 dakikada bir, başlamasına 24 saatten az kalan etkinliklerin katılımcılarına bir kez
 * hatırlatma gönderir.
 */
@Injectable()
export class EventsReviewService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(EventsReviewService.name);
  private timer?: ReturnType<typeof setInterval>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly communities: CommunitiesService,
    private readonly notifications: NotificationsService,
    private readonly config: ConfigService,
  ) {}

  onApplicationBootstrap(): void {
    if (this.config.get<string>('NODE_ENV') === 'test') return;
    this.timer = setInterval(() => {
      this.sendReminders().catch((error: unknown) =>
        this.logger.error('Etkinlik hatırlatmaları gönderilemedi', error),
      );
    }, REMINDER_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  /** Onay kuyruğu ve tüm etkinlikler. Bekleyenler en eskiden başlar. */
  async adminList(query: AdminListEventsQueryDto): Promise<Paginated<EventAdminDto>> {
    const where: Prisma.EventWhereInput = {
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(query.communityId ? { communityId: query.communityId } : {}),
      ...(query.search ? { searchText: { contains: foldSearchText(query.search) } } : {}),
    };
    const orderBy: Prisma.EventOrderByWithRelationInput =
      query.status === ApprovalStatus.PENDING ? { submittedAt: 'asc' } : { startsAt: 'desc' };
    const [items, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        include: eventAdminInclude,
        orderBy,
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.event.count({ where }),
    ]);
    return Paginated.of(items.map(toEventAdminDto), total, query);
  }

  async approve(id: string, actorId: string): Promise<EventAdminDto> {
    const event = await this.pendingOrThrow(id);
    if (event.endsAt <= new Date()) {
      throw new AppException(
        EventsErrorCode.EVENT_INVALID_DATES,
        'Etkinliğin tarihi geçmiş; onaylanamaz',
        HttpStatus.CONFLICT,
      );
    }
    const updated = await this.prisma.event.update({
      where: { id },
      data: { status: ApprovalStatus.APPROVED, reviewedAt: new Date(), rejectReason: null },
      include: eventAdminInclude,
    });
    await this.audit.log({
      actorId,
      action: 'events.approve',
      targetType: 'EVENT',
      targetId: id,
    });

    const managers = await this.organizers(event);
    await this.notifications.notify(managers, {
      type: NotificationType.EVENT,
      title: 'Etkinliğin onaylandı',
      body: `${event.title} yayında; öğrenciler artık katılabilir.`,
      route: `/events/${id}`,
    });
    const followers = (await this.communities.followerIds(event.communityId)).filter(
      (userId) => !managers.includes(userId),
    );
    await this.notifications.notify(followers, {
      type: NotificationType.COMMUNITY,
      title: `${updated.community.name} yeni bir etkinlik paylaştı`,
      body: `${event.title} · ${formatDateTimeTr(event.startsAt.toISOString())} · ${event.location}`,
      route: `/events/${id}`,
    });
    return toEventAdminDto(updated);
  }

  async reject(id: string, reason: string, actorId: string): Promise<EventAdminDto> {
    const event = await this.pendingOrThrow(id);
    const updated = await this.prisma.event.update({
      where: { id },
      data: { status: ApprovalStatus.REJECTED, reviewedAt: new Date(), rejectReason: reason },
      include: eventAdminInclude,
    });
    await this.audit.log({
      actorId,
      action: 'events.reject',
      targetType: 'EVENT',
      targetId: id,
      meta: { reason },
    });
    await this.notifications.notify(await this.organizers(event), {
      type: NotificationType.EVENT,
      title: 'Etkinliğin onaylanmadı',
      body: `${event.title}: ${reason}`,
      route: `/events/edit/${id}`,
    });
    return toEventAdminDto(updated);
  }

  /** Başlamasına 24 saatten az kalan etkinliklerin katılımcılarına bir kez hatırlatma */
  async sendReminders(now = new Date()): Promise<number> {
    const due = await this.prisma.event.findMany({
      where: {
        ...publishedWhere,
        cancelledAt: null,
        reminderSentAt: null,
        startsAt: { gt: now, lte: new Date(now.getTime() + REMINDER_BEFORE_MS) },
      },
      take: 20,
    });
    let sent = 0;
    for (const event of due) {
      // Önce işaretle: başka bir sunucu aynı anda gönderiyorsa yalnızca biri başarır
      const { count } = await this.prisma.event.updateMany({
        where: { id: event.id, reminderSentAt: null },
        data: { reminderSentAt: now },
      });
      if (count === 0) continue;
      const attendees = await this.prisma.eventAttendee.findMany({
        where: { eventId: event.id },
        select: { userId: true },
      });
      await this.notifications.notify(
        attendees.map((a) => a.userId),
        {
          type: NotificationType.EVENT,
          title: 'Etkinlik yaklaşıyor',
          body: `${event.title} · ${formatDateTimeTr(event.startsAt.toISOString())} · ${event.location}`,
          route: `/events/${event.id}`,
        },
      );
      sent += 1;
    }
    return sent;
  }

  /** Bildirim alacak düzenleyenler: topluluk yöneticileri ve etkinliği açan kişi */
  private async organizers(event: Event): Promise<string[]> {
    const managers = await this.communities.managerIds(event.communityId);
    return [...new Set([...managers, ...(event.createdById ? [event.createdById] : [])])];
  }

  private async pendingOrThrow(id: string): Promise<Event> {
    const event = await this.prisma.event.findFirst({ where: { id, deletedAt: null } });
    if (!event) throw eventNotFound();
    if (event.status !== ApprovalStatus.PENDING) {
      throw new AppException(
        EventsErrorCode.EVENT_NOT_PENDING,
        'Etkinlik onay beklemiyor',
        HttpStatus.CONFLICT,
      );
    }
    return event;
  }
}
