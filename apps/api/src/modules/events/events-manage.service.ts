import { HttpStatus, Injectable } from '@nestjs/common';
import { foldSearchText, formatDateTimeTr } from '@kampus/shared';
import { AppException, AuditService, type AuthUser, Paginated } from '../../common/index.js';
import type { Event, Prisma } from '../../generated/prisma/client.js';
import { ApprovalStatus, NotificationType } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CommunitiesService } from '../communities/communities.service.js';
import { MediaService } from '../media/media.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PlacesService } from '../places/places.service.js';
import { type AttendeeDto, attendeeInclude, toAttendeeDto } from './dto/attendee.dto.js';
import {
  type EventDto,
  eventListInclude,
  type ManagedEventDto,
  toManagedEventDto,
} from './dto/event.dto.js';
import type { CreateEventDto, UpdateEventDto } from './dto/event-input.dto.js';
import type { AttendeesQueryDto, ManagedEventsQueryDto } from './dto/list-events-query.dto.js';
import { EventsErrorCode } from './events.errors.js';
import { EventsService, eventNotFound } from './events.service.js';

const MAX_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
/** Bu durumlardaki etkinlik düzenlenebilir ve silinebilir */
const EDITABLE: ApprovalStatus[] = [ApprovalStatus.DRAFT, ApprovalStatus.REJECTED];

/**
 * Topluluk yöneticisinin etkinlik işleri: oluştur, düzenle, onaya gönder, iptal et, sil,
 * katılımcı listesi ve yoklama. Sahibi: Üye 3
 * Onaydaki (PENDING) ve yayındaki (APPROVED) etkinlik düzenlenemez; yayındaki iptal edilir.
 * Onaya gönderilince moderatör ve yöneticilere bildirim gider. Kapak fotoğrafı media modülüyle
 * yüklenir (purpose: EVENT); konum isteğe bağlı olarak haritadaki bir noktaya bağlanır.
 */
@Injectable()
export class EventsManageService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly communities: CommunitiesService,
    private readonly notifications: NotificationsService,
    private readonly events: EventsService,
    private readonly places: PlacesService,
    private readonly media: MediaService,
  ) {}

  async managed(
    query: ManagedEventsQueryDto,
    viewer: AuthUser,
  ): Promise<Paginated<ManagedEventDto>> {
    await this.communities.assertCanManage(viewer, query.communityId);
    const where = { communityId: query.communityId, deletedAt: null };
    const [items, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        include: eventListInclude(viewer.id),
        orderBy: { startsAt: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.event.count({ where }),
    ]);
    return Paginated.of(items.map(toManagedEventDto), total, query);
  }

  async create(dto: CreateEventDto, viewer: AuthUser, origin: string): Promise<EventDto> {
    await this.communities.assertCanManage(viewer, dto.communityId);
    const community = await this.communities.getActiveOrThrow(dto.communityId);
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    assertDates(startsAt, endsAt);
    if (dto.placeId) await this.places.getActiveOrThrow(dto.placeId);
    const [coverUrl = null] = dto.coverUrl
      ? await this.media.claim(viewer.id, [dto.coverUrl], 'EVENT', origin)
      : [];

    const now = new Date();
    const event = await this.prisma.event.create({
      data: {
        communityId: dto.communityId,
        createdById: viewer.id,
        title: dto.title,
        description: dto.description,
        category: dto.category,
        startsAt,
        endsAt,
        location: dto.location,
        placeId: dto.placeId ?? null,
        capacity: dto.capacity ?? null,
        priceKurus: dto.priceKurus || null,
        coverUrl,
        status: dto.submit ? ApprovalStatus.PENDING : ApprovalStatus.DRAFT,
        submittedAt: dto.submit ? now : null,
        searchText: searchTextOf(dto.title, dto.location, dto.description, community.name),
      },
    });
    await this.audit.log({
      actorId: viewer.id,
      action: dto.submit ? 'events.submit' : 'events.create',
      targetType: 'EVENT',
      targetId: event.id,
    });
    if (dto.submit) await this.alertReviewers(event.id, dto.title, community.name, viewer.id);
    return this.events.findOne(event.id, viewer);
  }

  async update(
    id: string,
    dto: UpdateEventDto,
    viewer: AuthUser,
    origin: string,
  ): Promise<EventDto> {
    const current = await this.manageableOrThrow(id, viewer);
    assertEditable(current);
    const startsAt = dto.startsAt ? new Date(dto.startsAt) : current.startsAt;
    const endsAt = dto.endsAt ? new Date(dto.endsAt) : current.endsAt;
    assertDates(startsAt, endsAt);
    if (dto.placeId) await this.places.getActiveOrThrow(dto.placeId);
    const coverUrl = await this.nextCover(current, dto.coverUrl, viewer.id, origin);

    const community = await this.communities.getActiveOrThrow(current.communityId);
    const title = dto.title ?? current.title;
    const location = dto.location ?? current.location;
    const description = dto.description ?? current.description;
    await this.prisma.event.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        category: dto.category,
        startsAt,
        endsAt,
        location: dto.location,
        placeId: dto.placeId,
        capacity: dto.capacity,
        priceKurus: dto.priceKurus === undefined ? undefined : dto.priceKurus || null,
        coverUrl,
        ...(dto.submit ? { status: ApprovalStatus.PENDING, submittedAt: new Date() } : {}),
        searchText: searchTextOf(title, location, description, community.name),
      },
    });
    await this.audit.log({
      actorId: viewer.id,
      action: dto.submit ? 'events.submit' : 'events.update',
      targetType: 'EVENT',
      targetId: id,
    });
    if (dto.submit) await this.alertReviewers(id, title, community.name, viewer.id);
    return this.events.findOne(id, viewer);
  }

  async submit(id: string, viewer: AuthUser): Promise<EventDto> {
    const event = await this.manageableOrThrow(id, viewer);
    assertEditable(event);
    assertDates(event.startsAt, event.endsAt);
    await this.prisma.event.update({
      where: { id },
      data: { status: ApprovalStatus.PENDING, submittedAt: new Date() },
    });
    await this.audit.log({
      actorId: viewer.id,
      action: 'events.submit',
      targetType: 'EVENT',
      targetId: id,
    });
    const community = await this.communities.getActiveOrThrow(event.communityId);
    await this.alertReviewers(id, event.title, community.name, viewer.id);
    return this.events.findOne(id, viewer);
  }

  /** Yayındaki etkinliği iptal eder ve katılanlara bildirir */
  async cancel(id: string, reason: string, viewer: AuthUser): Promise<EventDto> {
    const event = await this.manageableOrThrow(id, viewer);
    if (
      event.status !== ApprovalStatus.APPROVED ||
      event.cancelledAt ||
      event.endsAt <= new Date()
    ) {
      throw new AppException(
        EventsErrorCode.EVENT_NOT_CANCELLABLE,
        'Yalnızca yayındaki ve bitmemiş etkinlik iptal edilebilir',
        HttpStatus.CONFLICT,
      );
    }
    await this.prisma.event.update({
      where: { id },
      data: { cancelledAt: new Date(), cancelReason: reason },
    });
    await this.audit.log({
      actorId: viewer.id,
      action: 'events.cancel',
      targetType: 'EVENT',
      targetId: id,
      meta: { reason },
    });
    const attendees = await this.prisma.eventAttendee.findMany({
      where: { eventId: id },
      select: { userId: true },
    });
    await this.notifications.notify(
      attendees.map((a) => a.userId),
      {
        type: NotificationType.EVENT,
        title: 'Etkinlik iptal edildi',
        body: `${event.title} (${formatDateTimeTr(event.startsAt.toISOString())}): ${reason}`,
        route: `/events/${id}`,
      },
    );
    return this.events.findOne(id, viewer);
  }

  /** Taslak, onay bekleyen veya reddedilen etkinliği siler (yayındaki iptal edilir) */
  async remove(id: string, viewer: AuthUser): Promise<void> {
    const event = await this.manageableOrThrow(id, viewer);
    if (event.status === ApprovalStatus.APPROVED) {
      throw new AppException(
        EventsErrorCode.EVENT_NOT_EDITABLE,
        'Yayındaki etkinlik silinemez; iptal edebilirsin',
        HttpStatus.CONFLICT,
      );
    }
    await this.prisma.event.update({ where: { id }, data: { deletedAt: new Date() } });
    if (event.coverUrl) await this.media.release([event.coverUrl]);
    await this.audit.log({
      actorId: viewer.id,
      action: 'events.delete',
      targetType: 'EVENT',
      targetId: id,
    });
  }

  async attendees(
    id: string,
    query: AttendeesQueryDto,
    viewer: AuthUser,
  ): Promise<Paginated<AttendeeDto>> {
    await this.manageableOrThrow(id, viewer);
    const where: Prisma.EventAttendeeWhereInput = {
      eventId: id,
      ...(query.search
        ? {
            user: {
              OR: [
                { fullName: { contains: query.search, mode: 'insensitive' } },
                {
                  profile: {
                    is: {
                      department: {
                        is: { name: { contains: query.search, mode: 'insensitive' } },
                      },
                    },
                  },
                },
              ],
            },
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.eventAttendee.findMany({
        where,
        include: attendeeInclude,
        orderBy: { createdAt: 'asc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.eventAttendee.count({ where }),
    ]);
    return Paginated.of(items.map(toAttendeeDto), total, query);
  }

  async checkIn(
    id: string,
    userId: string,
    checkedIn: boolean,
    viewer: AuthUser,
  ): Promise<AttendeeDto> {
    await this.manageableOrThrow(id, viewer);
    const { count } = await this.prisma.eventAttendee.updateMany({
      where: { eventId: id, userId },
      data: { checkedInAt: checkedIn ? new Date() : null },
    });
    if (count === 0) {
      throw new AppException(
        EventsErrorCode.EVENT_ATTENDEE_NOT_FOUND,
        'Bu kişi etkinliğe katılmıyor',
        HttpStatus.NOT_FOUND,
      );
    }
    const row = await this.prisma.eventAttendee.findUniqueOrThrow({
      where: { eventId_userId: { eventId: id, userId } },
      include: attendeeInclude,
    });
    return toAttendeeDto(row);
  }

  /** Onay kuyruğuna düşen etkinliği moderatör ve yöneticilere haber verir */
  private async alertReviewers(
    id: string,
    title: string,
    communityName: string,
    senderId: string,
  ): Promise<void> {
    await this.notifications.notifyReviewers(
      {
        title: 'Onay bekleyen etkinlik',
        body: `${title} · ${communityName}`,
        route: `/events/${id}`,
      },
      senderId,
    );
  }

  /**
   * Düzenlemede kapak: alan gönderilmediyse aynı kalır; yeni yüklenen fotoğraf sahiplenilir,
   * eskisi temizliğe bırakılır; null gelirse kapak kaldırılır.
   */
  private async nextCover(
    current: Event,
    requested: string | null | undefined,
    userId: string,
    origin: string,
  ): Promise<string | null | undefined> {
    if (requested === undefined || requested === current.coverUrl) return undefined;
    const [claimed = null] = requested
      ? await this.media.claim(userId, [requested], 'EVENT', origin)
      : [];
    if (current.coverUrl) await this.media.release([current.coverUrl]);
    return claimed;
  }

  private async manageableOrThrow(id: string, viewer: AuthUser): Promise<Event> {
    const event = await this.prisma.event.findFirst({ where: { id, deletedAt: null } });
    if (!event) throw eventNotFound();
    await this.communities.assertCanManage(viewer, event.communityId);
    return event;
  }
}

function assertEditable(event: Event): void {
  if (!EDITABLE.includes(event.status)) {
    throw new AppException(
      EventsErrorCode.EVENT_NOT_EDITABLE,
      event.status === ApprovalStatus.PENDING
        ? 'Etkinlik onayda; sonuçlanana kadar düzenlenemez'
        : 'Yayındaki etkinlik düzenlenemez; gerekirse iptal edebilirsin',
      HttpStatus.CONFLICT,
    );
  }
}

/** Başlangıç gelecekte olmalı; bitiş başlangıçtan sonra ve en fazla 7 gün sonra */
export function assertDates(startsAt: Date, endsAt: Date, now = new Date()): void {
  const message =
    startsAt <= now
      ? 'Başlangıç zamanı gelecekte olmalı'
      : endsAt <= startsAt
        ? 'Bitiş, başlangıçtan sonra olmalı'
        : endsAt.getTime() - startsAt.getTime() > MAX_DURATION_MS
          ? 'Etkinlik en fazla 7 gün sürebilir'
          : null;
  if (message) throw new AppException(EventsErrorCode.EVENT_INVALID_DATES, message);
}

export function searchTextOf(
  title: string,
  location: string,
  description: string,
  communityName: string,
): string {
  return foldSearchText(`${title} ${location} ${communityName} ${description}`);
}
