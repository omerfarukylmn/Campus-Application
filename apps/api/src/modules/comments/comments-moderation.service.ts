import { Injectable, type OnModuleInit } from '@nestjs/common';
import type { CommentTargetType } from '@kampus/shared';
import { Paginated } from '../../common/index.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { NotificationType } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import {
  type ReportTargetPreview,
  type ReportTargetProvider,
  ReportTargetRegistry,
} from '../reports/report-targets.registry.js';
import { ReportsService } from '../reports/reports.service.js';
import { CommentTargetRegistry, targetKey } from './comment-targets.registry.js';
import { commentNotFound } from './comments.service.js';
import {
  type CommentAdminDto,
  commentAdminInclude,
  type CommentAdminRecord,
  toCommentAdminDto,
} from './dto/comment-admin.dto.js';
import type { AdminListCommentsQueryDto } from './dto/comment-input.dto.js';

const REMOVED_TARGET = 'Yayından kalkmış kayıt';

/**
 * Yorum moderasyonu. Sahibi: Üye 6
 * Yorumu şikayet edilebilir bir içerik olarak kaydeder (reports modülü kaldır/geri al için bunu
 * çağırır) ve paneldeki "Yorumlar" sekmesini besler. Kaldırma her zaman ReportsService.hide()
 * üzerinden yapılır; böylece açık şikayetler de kapanır ve işlem kaydı düşer.
 */
@Injectable()
export class CommentsModerationService implements ReportTargetProvider, OnModuleInit {
  readonly type = 'COMMENT' as const;

  constructor(
    private readonly prisma: PrismaService,
    private readonly reportTargets: ReportTargetRegistry,
    private readonly commentTargets: CommentTargetRegistry,
    private readonly notifications: NotificationsService,
    private readonly reports: ReportsService,
  ) {}

  onModuleInit(): void {
    this.reportTargets.register(this);
  }

  async preview(ids: string[]): Promise<Map<string, ReportTargetPreview>> {
    if (ids.length === 0) return new Map();
    const rows = await this.prisma.comment.findMany({
      where: { id: { in: ids } },
      include: commentAdminInclude,
    });
    const targets = await this.resolveTargets(rows);
    return new Map(
      rows.map((row) => {
        const target = targets.get(targetKey(row.targetType, row.targetId));
        return [
          row.id,
          {
            title: target?.title ?? REMOVED_TARGET,
            body: row.body,
            rating: row.rating,
            authorId: row.authorId,
            authorName: row.author.fullName,
            route: target?.route ?? null,
            state: row.deletedAt ? 'DELETED' : row.hiddenAt ? 'HIDDEN' : 'VISIBLE',
            autoHidden: row.hiddenAt !== null && row.hiddenById === null,
            hiddenReason: row.hiddenReason,
            createdAt: row.createdAt,
          },
        ];
      }),
    );
  }

  /** Yorumu yayından kaldırır; moderatör kaldırdıysa yazara gerekçesiyle bildirilir */
  async hide(id: string, reason: string, actorId: string | null): Promise<void> {
    const row = await this.prisma.comment.update({
      where: { id },
      data: { hiddenAt: new Date(), hiddenReason: reason, hiddenById: actorId },
    });
    if (!actorId) return;
    const title = await this.targetTitle(row.targetType as CommentTargetType, row.targetId);
    await this.notifications.notify([row.authorId], {
      type: NotificationType.SYSTEM,
      title: 'Yorumun kaldırıldı',
      body: `${title}: ${reason}`,
      route: '/comments/mine',
    });
  }

  async restore(id: string, _actorId: string): Promise<void> {
    const before = await this.prisma.comment.findUnique({ where: { id } });
    if (!before) throw commentNotFound();
    await this.prisma.comment.update({
      where: { id },
      data: { hiddenAt: null, hiddenReason: null, hiddenById: null },
    });
    // Otomatik gizlenmeden yazarın haberi yoktu; yalnızca moderatörün kaldırdığı geri gelince bildir
    if (!before.hiddenById) return;
    const target = (
      await this.commentTargets.resolveMany([
        { type: before.targetType as CommentTargetType, id: before.targetId },
      ])
    ).get(targetKey(before.targetType, before.targetId));
    await this.notifications.notify([before.authorId], {
      type: NotificationType.SYSTEM,
      title: 'Yorumun yeniden yayında',
      body: `${target?.title ?? REMOVED_TARGET}: moderatörler yorumunu yeniden yayına aldı.`,
      route: target?.route ?? '/comments/mine',
    });
  }

  /** Panel → Moderasyon → Yorumlar: en yeni önce, kaldırılanlar dahil */
  async adminList(query: AdminListCommentsQueryDto): Promise<Paginated<CommentAdminDto>> {
    // Türkçe büyük harf (KULAKLIK → kulaklık) için ikinci bir küçük harf biçimi de aranır
    const terms = query.search
      ? [...new Set([query.search, query.search.toLocaleLowerCase('tr-TR')])]
      : [];
    const where: Prisma.CommentWhereInput = {
      deletedAt: null,
      ...(query.targetType ? { targetType: query.targetType } : {}),
      ...(query.targetId ? { targetId: query.targetId } : {}),
      ...(query.status === 'hidden'
        ? { hiddenAt: { not: null } }
        : query.status === 'visible'
          ? { hiddenAt: null }
          : {}),
      ...(terms.length > 0
        ? {
            OR: terms.flatMap((term) => [
              { body: { contains: term, mode: 'insensitive' as const } },
              { author: { fullName: { contains: term, mode: 'insensitive' as const } } },
              { author: { email: { contains: term.toLowerCase() } } },
            ]),
          }
        : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.comment.findMany({
        where,
        include: commentAdminInclude,
        orderBy: { createdAt: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.comment.count({ where }),
    ]);
    return Paginated.of(await this.toAdminDtos(rows), total, query);
  }

  async adminOne(id: string): Promise<CommentAdminDto> {
    const row = await this.prisma.comment.findFirst({
      where: { id, deletedAt: null },
      include: commentAdminInclude,
    });
    if (!row) throw commentNotFound();
    const [dto] = await this.toAdminDtos([row]);
    return dto as CommentAdminDto;
  }

  private async toAdminDtos(rows: CommentAdminRecord[]): Promise<CommentAdminDto[]> {
    const [targets, openCounts] = await Promise.all([
      this.resolveTargets(rows),
      this.reports.openCounts(
        'COMMENT',
        rows.map((row) => row.id),
      ),
    ]);
    return rows.map((row) =>
      toCommentAdminDto(
        row,
        targets.get(targetKey(row.targetType, row.targetId)),
        openCounts.get(row.id) ?? 0,
      ),
    );
  }

  private resolveTargets(rows: { targetType: string; targetId: string }[]) {
    return this.commentTargets.resolveMany(
      rows.map((row) => ({ type: row.targetType as CommentTargetType, id: row.targetId })),
    );
  }

  private async targetTitle(type: CommentTargetType, id: string): Promise<string> {
    const targets = await this.commentTargets.resolveMany([{ type, id }]);
    return targets.get(targetKey(type, id))?.title ?? REMOVED_TARGET;
  }
}
