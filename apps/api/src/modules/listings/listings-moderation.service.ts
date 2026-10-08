import { Injectable, type OnModuleInit } from '@nestjs/common';
import { foldSearchText } from '@kampus/shared';
import { Paginated } from '../../common/index.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { NotificationType, ReportStatus } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import {
  type ReportTargetPreview,
  type ReportTargetProvider,
  ReportTargetRegistry,
} from '../reports/report-targets.registry.js';
import type { ListingAdminDto } from './dto/listing-admin.dto.js';
import type { AdminListListingsQueryDto } from './dto/listing-input.dto.js';
import { listingNotFound } from './listings.service.js';
import { listingOwnerInclude, statusWhere, toListingAdminDto } from './listings.mapper.js';

/**
 * İlan moderasyonu. Sahibi: Üye 7
 * İlanı şikayet edilebilir içerik olarak kaydeder (TargetType LISTING): şikayet eşiğinde kendiliğinden
 * gizlenir; moderatör Moderasyon'dan ya da Panel → İlanlar'dan kaldırır / geri alır (her zaman
 * ReportsService.hide/restore üzerinden; açık şikayetler kapanır, işlem kaydı düşer).
 */
@Injectable()
export class ListingsModerationService implements ReportTargetProvider, OnModuleInit {
  readonly type = 'LISTING' as const;

  constructor(
    private readonly prisma: PrismaService,
    private readonly reportTargets: ReportTargetRegistry,
    private readonly notifications: NotificationsService,
  ) {}

  onModuleInit(): void {
    this.reportTargets.register(this);
  }

  async preview(ids: string[]): Promise<Map<string, ReportTargetPreview>> {
    if (ids.length === 0) return new Map();
    const rows = await this.prisma.listing.findMany({
      where: { id: { in: ids } },
      include: { owner: { select: { fullName: true } } },
    });
    return new Map(
      rows.map((row) => [
        row.id,
        {
          title: row.title,
          body: row.description,
          rating: null,
          authorId: row.ownerId,
          authorName: row.owner.fullName,
          route: `/listings/${row.id}`,
          state: row.deletedAt ? 'DELETED' : row.hiddenAt ? 'HIDDEN' : 'VISIBLE',
          autoHidden: row.hiddenAt !== null && row.hiddenById === null,
          hiddenReason: row.hiddenReason,
          createdAt: row.createdAt,
        },
      ]),
    );
  }

  /** İlanı yayından kaldırır; moderatör kaldırdıysa sahibine gerekçesiyle bildirilir */
  async hide(id: string, reason: string, actorId: string | null): Promise<void> {
    const row = await this.prisma.listing.update({
      where: { id },
      data: { hiddenAt: new Date(), hiddenReason: reason, hiddenById: actorId },
    });
    if (!actorId) return;
    await this.notifications.notify([row.ownerId], {
      type: NotificationType.LISTING,
      title: 'İlanın kaldırıldı',
      body: `${row.title}: ${reason}`,
      route: '/listings/mine',
    });
  }

  async restore(id: string, _actorId: string): Promise<void> {
    const before = await this.prisma.listing.findUnique({ where: { id } });
    if (!before) throw listingNotFound();
    await this.prisma.listing.update({
      where: { id },
      data: { hiddenAt: null, hiddenReason: null, hiddenById: null },
    });
    // Otomatik gizlenmeden sahibinin haberi yoktu
    if (!before.hiddenById) return;
    await this.notifications.notify([before.ownerId], {
      type: NotificationType.LISTING,
      title: 'İlanın yeniden yayında',
      body: `${before.title}: moderatörler ilanını yeniden yayına aldı.`,
      route: `/listings/${id}`,
    });
  }

  /** Panel → İlanlar: en yeni önce; şikayet sayısıyla */
  async adminList(
    query: AdminListListingsQueryDto,
    now = new Date(),
  ): Promise<Paginated<ListingAdminDto>> {
    const term = query.search ? foldSearchText(query.search) : undefined;
    const where: Prisma.ListingWhereInput = {
      deletedAt: null,
      ...(query.kind ? { kind: query.kind } : {}),
      ...(query.status ? statusWhere(query.status, now) : {}),
      ...(term && query.search
        ? {
            OR: [
              { searchText: { contains: term } },
              { owner: { fullName: { contains: query.search, mode: 'insensitive' as const } } },
              { owner: { email: { contains: query.search.toLowerCase() } } },
            ],
          }
        : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.listing.findMany({
        where,
        include: listingOwnerInclude,
        orderBy: { createdAt: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.listing.count({ where }),
    ]);
    const counts = await this.openReportCounts(rows.map((r) => r.id));
    return Paginated.of(
      rows.map((row) => toListingAdminDto(row, { now, openReportCount: counts.get(row.id) ?? 0 })),
      total,
      query,
    );
  }

  async adminFindOne(id: string, now = new Date()): Promise<ListingAdminDto> {
    const row = await this.prisma.listing.findFirst({
      where: { id, deletedAt: null },
      include: listingOwnerInclude,
    });
    if (!row) throw listingNotFound();
    const counts = await this.openReportCounts([id]);
    return toListingAdminDto(row, { now, openReportCount: counts.get(id) ?? 0 });
  }

  private async openReportCounts(ids: string[]): Promise<Map<string, number>> {
    if (ids.length === 0) return new Map();
    const rows = await this.prisma.report.groupBy({
      by: ['targetId'],
      where: { targetType: 'LISTING', targetId: { in: ids }, status: ReportStatus.OPEN },
      _count: { _all: true },
    });
    return new Map(rows.map((r) => [r.targetId, r._count._all]));
  }
}
