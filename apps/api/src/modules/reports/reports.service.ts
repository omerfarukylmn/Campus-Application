import { HttpStatus, Injectable } from '@nestjs/common';
import { REPORT_RULES, type ReportReason, type ReportTargetType } from '@kampus/shared';
import { AppException, type AuthUser, AuditService, Paginated } from '../../common/index.js';
import { Prisma } from '../../generated/prisma/client.js';
import { NotificationType, ReportStatus } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import type { AdminListReportsQueryDto, CreateReportDto } from './dto/report-input.dto.js';
import {
  type ReportDetailDto,
  type ReportGroupDto,
  type ReportReceiptDto,
  toReportPreviewDto,
} from './dto/report.dto.js';
import {
  type ReportTargetPreview,
  type ReportTargetProvider,
  ReportTargetRegistry,
} from './report-targets.registry.js';
import { ReportsErrorCode } from './reports.errors.js';

/** Şikayet eşiğini geçen içeriğe yazılan gerekçe (yazara gösterilmez, panelde görünür) */
export const AUTO_HIDE_REASON = 'Çok sayıda şikayet aldı; moderatör inceleyene kadar gizlendi.';
const RESTORED_RESOLUTION = 'Moderatör içeriği yeniden yayına aldı.';

const OUTCOME_MESSAGES = {
  [ReportStatus.ACTIONED]: {
    title: 'Şikayetin sonuçlandı',
    body: 'Bildirdiğin içerik topluluk kurallarına aykırı bulundu ve kaldırıldı. Teşekkürler!',
  },
  [ReportStatus.DISMISSED]: {
    title: 'Şikayetin incelendi',
    body: 'Bildirdiğin içeriği inceledik; topluluk kurallarına aykırı bulmadık.',
  },
} as const;

/**
 * Şikayetler ve moderasyon. Sahibi: Üye 6
 * Kullanıcı bir içeriği bir kez şikayet eder; aynı içeriğe gelen şikayetler panelde tek satırda
 * toplanır. Moderatör içeriği kaldırır (yazara ve şikayet edenlere bildirim gider) ya da şikayetleri
 * kapatır. Belirli sayıda farklı kişi şikayet ederse içerik moderatör bakana kadar gizlenir.
 * İçeriğin kendisini kaldırmak/geri almak içerik türünün sağlayıcısındadır (ReportTargetProvider).
 */
@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly registry: ReportTargetRegistry,
  ) {}

  async create(dto: CreateReportDto, reporter: AuthUser): Promise<ReportReceiptDto> {
    const provider = this.providerOf(dto.targetType);
    const preview = (await provider.preview([dto.targetId])).get(dto.targetId);
    if (!preview || preview.state === 'DELETED') throw targetNotFound();
    if (preview.authorId === reporter.id) {
      throw new AppException(
        ReportsErrorCode.REPORT_OWN_CONTENT,
        'Kendi içeriğini şikayet edemezsin',
        HttpStatus.BAD_REQUEST,
      );
    }
    const note = dto.note?.trim() || null;
    if (dto.reason === 'OTHER' && (note?.length ?? 0) < REPORT_RULES.OTHER_NOTE_MIN) {
      throw new AppException(
        ReportsErrorCode.REPORT_NOTE_REQUIRED,
        `"Diğer" seçtiğinde kısaca açıkla (en az ${REPORT_RULES.OTHER_NOTE_MIN} karakter)`,
        HttpStatus.BAD_REQUEST,
      );
    }

    const key = {
      targetType: dto.targetType,
      targetId: dto.targetId,
      reporterId: reporter.id,
    };
    const existing = await this.prisma.report.findUnique({
      where: { targetType_targetId_reporterId: key },
    });
    if (existing?.status === ReportStatus.OPEN) return { alreadyReported: true };
    try {
      if (existing) {
        // Daha önce sonuçlanmış şikayet: içerik yine sorunluysa yeniden açılır
        await this.prisma.report.update({
          where: { id: existing.id },
          data: {
            reason: dto.reason,
            note,
            status: ReportStatus.OPEN,
            resolvedAt: null,
            resolvedById: null,
            resolution: null,
          },
        });
      } else {
        await this.prisma.report.create({ data: { ...key, reason: dto.reason, note } });
      }
    } catch (error) {
      // Aynı kişinin eşzamanlı ikinci isteği
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return { alreadyReported: true };
      }
      throw error;
    }
    await this.autoHide(provider, dto.targetId, preview);
    return { alreadyReported: false };
  }

  /** Moderasyon kuyruğu: içerik başına bir satır. Açık şikayetler en eskiden başlar. */
  async adminQueue(query: AdminListReportsQueryDto): Promise<Paginated<ReportGroupDto>> {
    const status = query.status ?? ReportStatus.OPEN;
    const where: Prisma.ReportWhereInput = {
      status,
      ...(query.targetType ? { targetType: query.targetType } : {}),
    };
    const [groups, all] = await Promise.all([
      this.prisma.report.groupBy({
        by: ['targetType', 'targetId'],
        where,
        _count: { _all: true },
        _min: { createdAt: true },
        _max: { createdAt: true },
        orderBy:
          status === ReportStatus.OPEN
            ? { _min: { createdAt: 'asc' } }
            : { _max: { createdAt: 'desc' } },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.report.groupBy({ by: ['targetType', 'targetId'], where }),
    ]);
    if (groups.length === 0) return Paginated.of([], all.length, query);

    const pairs = groups.map((g) => ({ targetType: g.targetType, targetId: g.targetId }));
    const [reasonRows, previews] = await Promise.all([
      this.prisma.report.groupBy({
        by: ['targetType', 'targetId', 'reason'],
        where: { status, OR: pairs },
        _count: { _all: true },
      }),
      this.previews(pairs.map((p) => ({ type: p.targetType as ReportTargetType, id: p.targetId }))),
    ]);

    const items = groups.map((group): ReportGroupDto => {
      const preview = previews.get(group.targetId);
      return {
        targetType: group.targetType as ReportTargetType,
        targetId: group.targetId,
        status,
        reportCount: group._count._all,
        reasons: reasonRows
          .filter((r) => r.targetType === group.targetType && r.targetId === group.targetId)
          .map((r) => ({ reason: r.reason as ReportReason, count: r._count._all }))
          .sort((a, b) => b.count - a.count),
        firstReportedAt: (group._min.createdAt ?? new Date(0)).toISOString(),
        lastReportedAt: (group._max.createdAt ?? new Date(0)).toISOString(),
        preview: preview ? toReportPreviewDto(preview) : null,
      };
    });
    return Paginated.of(items, all.length, query);
  }

  async adminDetail(type: ReportTargetType, targetId: string): Promise<ReportDetailDto> {
    const [reports, previews] = await Promise.all([
      this.prisma.report.findMany({
        where: { targetType: type, targetId },
        orderBy: { createdAt: 'desc' },
      }),
      this.previews([{ type, id: targetId }]),
    ]);
    const preview = previews.get(targetId);
    if (reports.length === 0 && !preview) throw targetNotFound();
    return {
      targetType: type,
      targetId,
      preview: preview ? toReportPreviewDto(preview) : null,
      openCount: reports.filter((r) => r.status === ReportStatus.OPEN).length,
      reports: reports.map((r) => ({
        id: r.id,
        reason: r.reason as ReportReason,
        note: r.note,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
        resolvedAt: r.resolvedAt?.toISOString() ?? null,
        resolution: r.resolution,
      })),
    };
  }

  /**
   * İçeriği kaldırır ve açık şikayetleri "kaldırıldı" olarak kapatır. Şikayet olmadan da çağrılabilir
   * (panelde yorumlar sekmesi). Yazar, sağlayıcının hide() içinde bilgilendirilir.
   */
  async hide(
    type: ReportTargetType,
    targetId: string,
    reason: string,
    actorId: string,
  ): Promise<ReportDetailDto> {
    const provider = this.providerOf(type);
    await this.existingOrThrow(provider, targetId);
    await provider.hide(targetId, reason, actorId);
    const resolved = await this.resolveOpen(type, targetId, ReportStatus.ACTIONED, actorId, reason);
    await this.audit.log({
      actorId,
      action: 'reports.hide',
      targetType: type,
      targetId,
      meta: { reason, reports: resolved.length },
    });
    await this.notifyReporters(resolved, ReportStatus.ACTIONED);
    return this.adminDetail(type, targetId);
  }

  /** "Sorun yok": açık şikayetleri kapatır; içerik eşikten gizlendiyse yeniden yayına alır */
  async dismiss(
    type: ReportTargetType,
    targetId: string,
    note: string | undefined,
    actorId: string,
  ): Promise<ReportDetailDto> {
    const provider = this.providerOf(type);
    const preview = (await provider.preview([targetId])).get(targetId);
    const resolved = await this.resolveOpen(
      type,
      targetId,
      ReportStatus.DISMISSED,
      actorId,
      note?.trim() || null,
    );
    if (resolved.length === 0) {
      throw new AppException(
        ReportsErrorCode.REPORT_NOT_OPEN,
        'Bu içerik için inceleme bekleyen şikayet yok',
        HttpStatus.CONFLICT,
      );
    }
    if (preview?.state === 'HIDDEN' && preview.autoHidden) {
      await provider.restore(targetId, actorId);
    }
    await this.audit.log({
      actorId,
      action: 'reports.dismiss',
      targetType: type,
      targetId,
      meta: { reports: resolved.length, ...(note ? { note } : {}) },
    });
    await this.notifyReporters(resolved, ReportStatus.DISMISSED);
    return this.adminDetail(type, targetId);
  }

  /** Kaldırılan içeriği geri alır; o içeriğe ait şikayetler "sorun yok" olarak kapanır */
  async restore(
    type: ReportTargetType,
    targetId: string,
    actorId: string,
  ): Promise<ReportDetailDto> {
    const provider = this.providerOf(type);
    const preview = await this.existingOrThrow(provider, targetId);
    if (preview.state !== 'HIDDEN') {
      throw new AppException(
        ReportsErrorCode.REPORT_TARGET_NOT_HIDDEN,
        'İçerik zaten yayında',
        HttpStatus.CONFLICT,
      );
    }
    await provider.restore(targetId, actorId);
    await this.prisma.report.updateMany({
      where: {
        targetType: type,
        targetId,
        status: { in: [ReportStatus.OPEN, ReportStatus.ACTIONED] },
      },
      data: {
        status: ReportStatus.DISMISSED,
        resolvedAt: new Date(),
        resolvedById: actorId,
        resolution: RESTORED_RESOLUTION,
      },
    });
    await this.audit.log({ actorId, action: 'reports.restore', targetType: type, targetId });
    return this.adminDetail(type, targetId);
  }

  /** Panel listelerindeki "açık şikayet" sayısı (ör. yorumlar sekmesi) */
  async openCounts(type: ReportTargetType, ids: string[]): Promise<Map<string, number>> {
    if (ids.length === 0) return new Map();
    const rows = await this.prisma.report.groupBy({
      by: ['targetId'],
      where: { targetType: type, targetId: { in: ids }, status: ReportStatus.OPEN },
      _count: { _all: true },
    });
    return new Map(rows.map((r) => [r.targetId, r._count._all]));
  }

  /**
   * İçerik yazarınca silindiğinde açık şikayetleri sessizce kapatır (kuyrukta beklemesin).
   * Bildirim gitmez; sağlayıcılar silme işleminden sonra çağırır.
   */
  async closeOpen(type: ReportTargetType, ids: string[], resolution: string): Promise<void> {
    if (ids.length === 0) return;
    await this.prisma.report.updateMany({
      where: { targetType: type, targetId: { in: ids }, status: ReportStatus.OPEN },
      data: { status: ReportStatus.DISMISSED, resolvedAt: new Date(), resolution },
    });
  }

  /** Panelin menüsündeki rozet: inceleme bekleyen içerik sayısı */
  async openTargetCount(): Promise<number> {
    const groups = await this.prisma.report.groupBy({
      by: ['targetType', 'targetId'],
      where: { status: ReportStatus.OPEN },
    });
    return groups.length;
  }

  private async autoHide(
    provider: ReportTargetProvider,
    targetId: string,
    preview: ReportTargetPreview,
  ): Promise<void> {
    if (preview.state !== 'VISIBLE') return;
    const open = await this.prisma.report.count({
      where: { targetType: provider.type, targetId, status: ReportStatus.OPEN },
    });
    if (open < REPORT_RULES.AUTO_HIDE_THRESHOLD) return;
    await provider.hide(targetId, AUTO_HIDE_REASON, null);
    await this.audit.log({
      actorId: null,
      action: 'reports.auto_hide',
      targetType: provider.type,
      targetId,
      meta: { openReports: open },
    });
  }

  private resolveOpen(
    type: ReportTargetType,
    targetId: string,
    status: ReportStatus,
    actorId: string,
    resolution: string | null,
  ): Promise<{ reporterId: string | null }[]> {
    return this.prisma.report.updateManyAndReturn({
      where: { targetType: type, targetId, status: ReportStatus.OPEN },
      data: { status, resolvedAt: new Date(), resolvedById: actorId, resolution },
      select: { reporterId: true },
    });
  }

  private async notifyReporters(
    rows: { reporterId: string | null }[],
    outcome: typeof ReportStatus.ACTIONED | typeof ReportStatus.DISMISSED,
  ): Promise<void> {
    const reporters = [...new Set(rows.flatMap((r) => (r.reporterId ? [r.reporterId] : [])))];
    if (reporters.length === 0) return;
    await this.notifications.notify(reporters, {
      type: NotificationType.SYSTEM,
      ...OUTCOME_MESSAGES[outcome],
    });
  }

  private async previews(
    targets: { type: ReportTargetType; id: string }[],
  ): Promise<Map<string, ReportTargetPreview>> {
    const byType = new Map<ReportTargetType, string[]>();
    for (const target of targets) {
      byType.set(target.type, [...(byType.get(target.type) ?? []), target.id]);
    }
    const maps = await Promise.all(
      [...byType].map(([type, ids]) => this.registry.get(type)?.preview(ids) ?? new Map()),
    );
    return new Map(maps.flatMap((map) => [...map]));
  }

  private async existingOrThrow(
    provider: ReportTargetProvider,
    targetId: string,
  ): Promise<ReportTargetPreview> {
    const preview = (await provider.preview([targetId])).get(targetId);
    if (!preview || preview.state === 'DELETED') throw targetNotFound();
    return preview;
  }

  private providerOf(type: ReportTargetType): ReportTargetProvider {
    const provider = this.registry.get(type);
    if (!provider) {
      throw new AppException(
        ReportsErrorCode.REPORT_TARGET_UNSUPPORTED,
        'Bu içerik türü henüz şikayet edilemiyor',
        HttpStatus.BAD_REQUEST,
      );
    }
    return provider;
  }
}

const targetNotFound = () =>
  new AppException(
    ReportsErrorCode.REPORT_TARGET_NOT_FOUND,
    'Şikayet edilen içerik bulunamadı',
    HttpStatus.NOT_FOUND,
  );
