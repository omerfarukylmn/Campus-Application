import {
  HttpStatus,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { foldSearchText } from '@kampus/shared';
import { AppException, AuditService, Paginated, toOrderBy } from '../../common/index.js';
import type { Announcement, Prisma } from '../../generated/prisma/client.js';
import { NotificationType } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { AnnouncementsErrorCode } from './announcements.errors.js';
import {
  type AnnouncementAdminDto,
  type AnnouncementDto,
  type AnnouncementStatus,
  type AnnouncementSummaryDto,
  excerptOf,
  toAnnouncementAdminDto,
  toAnnouncementDto,
  toAnnouncementSummaryDto,
} from './dto/announcement.dto.js';
import type { CreateAnnouncementDto } from './dto/create-announcement.dto.js';
import type {
  AdminListAnnouncementsQueryDto,
  ListAnnouncementsQueryDto,
} from './dto/list-announcements-query.dto.js';
import type { UpdateAnnouncementDto } from './dto/update-announcement.dto.js';

const SORTABLE_FIELDS = ['createdAt', 'publishedAt', 'title'] as const;
/** Zamanlanmış duyuruların bildirimini kontrol aralığı */
const DISPATCH_INTERVAL_MS = 60_000;
/** Yayın anından bu kadar sonra hâlâ gönderilmemişse bildirim artık gönderilmez (eski haber) */
const NOTIFY_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Şu an listede görünen duyurular */
export function visibleWhere(now = new Date()): Prisma.AnnouncementWhereInput {
  return {
    deletedAt: null,
    publishedAt: { lte: now },
    OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
  };
}

function statusWhere(status: AnnouncementStatus, now: Date): Prisma.AnnouncementWhereInput {
  switch (status) {
    case 'DRAFT':
      return { publishedAt: null };
    case 'SCHEDULED':
      return { publishedAt: { gt: now } };
    case 'EXPIRED':
      return { publishedAt: { not: null }, expiresAt: { lte: now } };
    case 'PUBLISHED':
      return visibleWhere(now);
  }
}

const toDate = (value: string | null | undefined): Date | null | undefined =>
  value === undefined ? undefined : value === null ? null : new Date(value);

/**
 * Duyurular. Sahibi: Üye 1
 * Yayın tarihi gelecekte olan duyuru o an geldiğinde kendiliğinden listede görünür; "bildirim gönder"
 * seçiliyse yayına girdiği dakika herkese bildirim gider (her sunucu dakikada bir kontrol eder,
 * aynı duyuru iki kez gönderilmez).
 */
@Injectable()
export class AnnouncementsService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(AnnouncementsService.name);
  private timer?: ReturnType<typeof setInterval>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly config: ConfigService,
  ) {}

  onApplicationBootstrap(): void {
    if (this.config.get<string>('NODE_ENV') === 'test') return;
    this.timer = setInterval(() => {
      this.dispatchDue().catch((error: unknown) =>
        this.logger.error('Duyuru bildirimleri gönderilemedi', error),
      );
    }, DISPATCH_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  // ---------------------------------------------------------------- herkese açık

  async list(query: ListAnnouncementsQueryDto): Promise<Paginated<AnnouncementSummaryDto>> {
    const where: Prisma.AnnouncementWhereInput = {
      ...visibleWhere(),
      ...(query.category ? { category: query.category } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.announcement.findMany({
        where,
        orderBy: [{ isPinned: 'desc' }, { publishedAt: 'desc' }],
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.announcement.count({ where }),
    ]);
    return Paginated.of(items.map(toAnnouncementSummaryDto), total, query);
  }

  async findPublished(id: string): Promise<AnnouncementDto> {
    const announcement = await this.prisma.announcement.findFirst({
      where: { id, ...visibleWhere() },
    });
    if (!announcement) throw notFound();
    return toAnnouncementDto(announcement);
  }

  /** Arama: sorgu foldSearchText'ten geçmiş olmalı */
  async search(
    foldedQuery: string,
    limit: number,
  ): Promise<{ total: number; items: Announcement[] }> {
    const where = { ...visibleWhere(), searchText: { contains: foldedQuery } };
    const [items, total] = await Promise.all([
      this.prisma.announcement.findMany({ where, orderBy: { publishedAt: 'desc' }, take: limit }),
      this.prisma.announcement.count({ where }),
    ]);
    return { total, items };
  }

  // ---------------------------------------------------------------- panel

  async adminList(query: AdminListAnnouncementsQueryDto): Promise<Paginated<AnnouncementAdminDto>> {
    const now = new Date();
    const where: Prisma.AnnouncementWhereInput = {
      AND: [
        { deletedAt: null },
        query.category ? { category: query.category } : {},
        query.search ? { searchText: { contains: foldSearchText(query.search) } } : {},
        query.status ? statusWhere(query.status, now) : {},
      ],
    };
    const orderBy = toOrderBy(query.sort, SORTABLE_FIELDS, { createdAt: 'desc' });
    const [items, total] = await Promise.all([
      this.prisma.announcement.findMany({ where, orderBy, skip: query.skip, take: query.limit }),
      this.prisma.announcement.count({ where }),
    ]);
    return Paginated.of(items.map(toAnnouncementAdminDto), total, query);
  }

  async create(dto: CreateAnnouncementDto, actorId: string): Promise<AnnouncementAdminDto> {
    const publishedAt = toDate(dto.publishedAt) ?? null;
    const expiresAt = toDate(dto.expiresAt) ?? null;
    assertDates(publishedAt, expiresAt);

    const announcement = await this.prisma.announcement.create({
      data: {
        title: dto.title,
        body: dto.body,
        category: dto.category,
        unit: dto.unit,
        isPinned: dto.isPinned ?? false,
        publishedAt,
        expiresAt,
        keyDates: toJson(dto.keyDates ?? []),
        attachments: toJson(dto.attachments ?? []),
        notify: dto.notify ?? false,
        searchText: searchTextOf(dto.title, dto.unit, dto.body),
      },
    });
    await this.audit.log({
      actorId,
      action: 'announcements.create',
      targetType: 'ANNOUNCEMENT',
      targetId: announcement.id,
    });
    return this.afterSave(announcement);
  }

  async update(
    id: string,
    dto: UpdateAnnouncementDto,
    actorId: string,
  ): Promise<AnnouncementAdminDto> {
    const current = await this.getOrThrow(id);
    const publishedAt = toDate(dto.publishedAt);
    const expiresAt = toDate(dto.expiresAt);
    assertDates(
      publishedAt === undefined ? current.publishedAt : publishedAt,
      expiresAt === undefined ? current.expiresAt : expiresAt,
    );

    const title = dto.title ?? current.title;
    const unit = dto.unit ?? current.unit;
    const body = dto.body ?? current.body;
    const announcement = await this.prisma.announcement.update({
      where: { id },
      data: {
        title: dto.title,
        body: dto.body,
        category: dto.category,
        unit: dto.unit,
        isPinned: dto.isPinned,
        publishedAt,
        expiresAt,
        keyDates: dto.keyDates ? toJson(dto.keyDates) : undefined,
        attachments: dto.attachments ? toJson(dto.attachments) : undefined,
        notify: dto.notify,
        searchText: searchTextOf(title, unit, body),
      },
    });
    await this.audit.log({
      actorId,
      action: 'announcements.update',
      targetType: 'ANNOUNCEMENT',
      targetId: id,
    });
    return this.afterSave(announcement);
  }

  async remove(id: string, actorId: string): Promise<void> {
    await this.getOrThrow(id);
    await this.prisma.announcement.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.audit.log({
      actorId,
      action: 'announcements.delete',
      targetType: 'ANNOUNCEMENT',
      targetId: id,
    });
  }

  /**
   * Yayına girmiş, bildirimi istenmiş ama henüz gönderilmemiş duyuruların bildirimini gönderir.
   * Dakikada bir ve her kayıttan sonra çalışır. Gönderilen duyuru sayısını döndürür.
   */
  async dispatchDue(now = new Date()): Promise<number> {
    const due = await this.prisma.announcement.findMany({
      where: {
        ...visibleWhere(now),
        notify: true,
        notifiedAt: null,
        publishedAt: { lte: now, gte: new Date(now.getTime() - NOTIFY_WINDOW_MS) },
      },
      orderBy: { publishedAt: 'asc' },
      take: 10,
    });

    let sent = 0;
    for (const announcement of due) {
      // Önce işaretle: başka bir sunucu aynı anda gönderiyorsa yalnızca biri başarır
      const { count } = await this.prisma.announcement.updateMany({
        where: { id: announcement.id, notifiedAt: null },
        data: { notifiedAt: now },
      });
      if (count === 0) continue;
      await this.notifications.broadcast({
        type: NotificationType.ANNOUNCEMENT,
        title: announcement.title,
        body: `${announcement.unit} · ${excerptOf(announcement.body, 100)}`,
        route: `/announcements/${announcement.id}`,
      });
      sent += 1;
    }
    return sent;
  }

  private async afterSave(announcement: Announcement): Promise<AnnouncementAdminDto> {
    if (announcement.notify && !announcement.notifiedAt) {
      const sent = await this.dispatchDue();
      if (sent > 0) return toAnnouncementAdminDto(await this.getOrThrow(announcement.id));
    }
    return toAnnouncementAdminDto(announcement);
  }

  private async getOrThrow(id: string): Promise<Announcement> {
    const announcement = await this.prisma.announcement.findFirst({
      where: { id, deletedAt: null },
    });
    if (!announcement) throw notFound();
    return announcement;
  }
}

function notFound(): AppException {
  return new AppException(
    AnnouncementsErrorCode.ANNOUNCEMENT_NOT_FOUND,
    'Duyuru bulunamadı veya yayından kaldırıldı',
    HttpStatus.NOT_FOUND,
  );
}

function assertDates(publishedAt: Date | null, expiresAt: Date | null): void {
  if (expiresAt && expiresAt <= (publishedAt ?? new Date())) {
    throw new AppException(
      AnnouncementsErrorCode.ANNOUNCEMENT_INVALID_DATES,
      'Bitiş tarihi yayın tarihinden sonra olmalı',
    );
  }
}

export function searchTextOf(title: string, unit: string, body: string): string {
  return foldSearchText(`${title} ${unit} ${body}`);
}

const toJson = (value: object[]): Prisma.InputJsonValue =>
  value.map((item) => ({ ...item })) as Prisma.InputJsonValue;
