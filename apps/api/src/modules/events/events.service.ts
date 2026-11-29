import { HttpStatus, Injectable, type OnModuleInit } from '@nestjs/common';
import { Role } from '@kampus/shared';
import {
  AppException,
  type AuthUser,
  Paginated,
  type PaginationQueryDto,
  UserLifecycleService,
} from '../../common/index.js';
import { Prisma } from '../../generated/prisma/client.js';
import { ApprovalStatus } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CommunitiesService } from '../communities/communities.service.js';
import { rangeOf } from './date-range.js';
import {
  type AttendanceDto,
  type EventDto,
  eventDetailInclude,
  eventListInclude,
  type EventListRecord,
  type EventSummaryDto,
  toEventDto,
  toEventSummaryDto,
} from './dto/event.dto.js';
import type { JoinedEventsQueryDto, ListEventsQueryDto } from './dto/list-events-query.dto.js';
import { EventsErrorCode } from './events.errors.js';

/** Herkese açık etkinlik: onaylı, silinmemiş, topluluğu etkin */
export const publishedWhere = {
  status: ApprovalStatus.APPROVED,
  deletedAt: null,
  community: { deletedAt: null, isActive: true },
} satisfies Prisma.EventWhereInput;

export const eventNotFound = () =>
  new AppException(EventsErrorCode.EVENT_NOT_FOUND, 'Etkinlik bulunamadı', HttpStatus.NOT_FOUND);

/**
 * Etkinlik listesi, detay ve katılım. Sahibi: Üye 3
 * Kontenjan kontrolü tek bir koşullu güncellemeyle yapılır (attendeeCount < capacity); aynı anda
 * katılan iki kişi kontenjanı aşamaz.
 */
@Injectable()
export class EventsService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly communities: CommunitiesService,
    private readonly lifecycle: UserLifecycleService,
  ) {}

  onModuleInit(): void {
    this.lifecycle.onUserDeleted((userId) => this.removeAttendances(userId));
  }

  /** Keşfet ve topluluk profili: iptal edilmemiş etkinlikler; yaklaşanlar yakından uzağa */
  async list(query: ListEventsQueryDto, viewer?: AuthUser): Promise<Paginated<EventSummaryDto>> {
    const now = new Date();
    const past = query.scope === 'past';
    const range = query.range && !past ? rangeOf(query.range, now) : null;
    const where: Prisma.EventWhereInput = {
      ...publishedWhere,
      cancelledAt: null,
      ...(query.category ? { category: query.category } : {}),
      ...(query.communityId ? { communityId: query.communityId } : {}),
      ...(past
        ? { endsAt: { lt: now } }
        : range
          ? { startsAt: { lt: range.to }, endsAt: { gte: range.from } }
          : { endsAt: { gte: now } }),
    };
    return this.page(where, past ? 'desc' : 'asc', query, viewer);
  }

  /** Katıldıklarım: iptal edilenler de görünür (kartta "iptal edildi") */
  async joined(query: JoinedEventsQueryDto, viewer: AuthUser): Promise<Paginated<EventSummaryDto>> {
    const now = new Date();
    const past = query.scope === 'past';
    const where: Prisma.EventWhereInput = {
      ...publishedWhere,
      attendees: { some: { userId: viewer.id } },
      endsAt: past ? { lt: now } : { gte: now },
    };
    return this.page(where, past ? 'desc' : 'asc', query, viewer);
  }

  /** Yayında değilse yalnızca topluluğun yöneticisi, admin ve moderatör görebilir */
  async findOne(id: string, viewer?: AuthUser): Promise<EventDto> {
    const event = await this.prisma.event.findFirst({
      where: { id, deletedAt: null, community: { deletedAt: null } },
      include: eventDetailInclude(viewer?.id),
    });
    if (!event) throw eventNotFound();
    const canManage = await this.communities.canManage(viewer, event.communityId);
    const reviewer = !!viewer?.roles.some((r) => r === Role.ADMIN || r === Role.MODERATOR);
    if (event.status !== ApprovalStatus.APPROVED && !canManage && !reviewer) {
      throw eventNotFound();
    }
    return toEventDto(event, viewer, canManage);
  }

  async attend(id: string, userId: string): Promise<AttendanceDto> {
    const event = await this.joinableOrThrow(id);
    const existing = await this.prisma.eventAttendee.findUnique({
      where: { eventId_userId: { eventId: id, userId } },
    });
    if (existing) return { attending: true, attendeeCount: event.attendeeCount };

    try {
      const attendeeCount = await this.prisma.$transaction(async (tx) => {
        const { count } = await tx.event.updateMany({
          where: {
            id,
            OR: [{ capacity: null }, { attendeeCount: { lt: this.prisma.event.fields.capacity } }],
          },
          data: { attendeeCount: { increment: 1 } },
        });
        if (count === 0) {
          throw new AppException(
            EventsErrorCode.EVENT_FULL,
            'Kontenjan doldu',
            HttpStatus.CONFLICT,
          );
        }
        await tx.eventAttendee.create({ data: { eventId: id, userId } });
        const updated = await tx.event.findUniqueOrThrow({
          where: { id },
          select: { attendeeCount: true },
        });
        return updated.attendeeCount;
      });
      return { attending: true, attendeeCount };
    } catch (error) {
      // Aynı kişinin eşzamanlı ikinci isteği: zaten katılıyor
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return { attending: true, attendeeCount: (await this.joinableOrThrow(id)).attendeeCount };
      }
      throw error;
    }
  }

  async leave(id: string, userId: string): Promise<AttendanceDto> {
    const event = await this.joinableOrThrow(id);
    const attendeeCount = await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.eventAttendee.deleteMany({ where: { eventId: id, userId } });
      if (count === 0) return event.attendeeCount;
      const updated = await tx.event.update({
        where: { id },
        data: { attendeeCount: { decrement: 1 } },
        select: { attendeeCount: true },
      });
      return updated.attendeeCount;
    });
    return { attending: false, attendeeCount };
  }

  /** Arama: yaklaşan ve iptal edilmemiş etkinlikler. Sorgu foldSearchText'ten geçmiş olmalı */
  async search(
    foldedQuery: string,
    limit: number,
  ): Promise<{ total: number; items: EventListRecord[] }> {
    const where: Prisma.EventWhereInput = {
      ...publishedWhere,
      cancelledAt: null,
      endsAt: { gte: new Date() },
      searchText: { contains: foldedQuery },
    };
    const [items, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        include: eventListInclude(),
        orderBy: { startsAt: 'asc' },
        take: limit,
      }),
      this.prisma.event.count({ where }),
    ]);
    return { total, items };
  }

  private async page(
    where: Prisma.EventWhereInput,
    direction: 'asc' | 'desc',
    query: PaginationQueryDto,
    viewer?: AuthUser,
  ): Promise<Paginated<EventSummaryDto>> {
    const [items, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        include: eventListInclude(viewer?.id),
        orderBy: { startsAt: direction },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.event.count({ where }),
    ]);
    return Paginated.of(items.map(toEventSummaryDto), total, query);
  }

  /** Katılım değişebilir: yayında, iptal edilmemiş ve bitmemiş */
  private async joinableOrThrow(id: string) {
    const event = await this.prisma.event.findFirst({ where: { id, ...publishedWhere } });
    if (!event) throw eventNotFound();
    if (event.cancelledAt || event.endsAt <= new Date()) {
      throw new AppException(
        EventsErrorCode.EVENT_NOT_JOINABLE,
        event.cancelledAt ? 'Etkinlik iptal edildi' : 'Etkinlik sona erdi',
        HttpStatus.CONFLICT,
      );
    }
    return event;
  }

  private async removeAttendances(userId: string): Promise<void> {
    const rows = await this.prisma.eventAttendee.findMany({
      where: { userId },
      select: { eventId: true },
    });
    if (rows.length === 0) return;
    await this.prisma.$transaction([
      this.prisma.event.updateMany({
        where: { id: { in: rows.map((row) => row.eventId) } },
        data: { attendeeCount: { decrement: 1 } },
      }),
      this.prisma.eventAttendee.deleteMany({ where: { userId } }),
    ]);
  }
}
