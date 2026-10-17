import { Injectable, type OnModuleInit } from '@nestjs/common';
import type { CommentTargetType } from '@kampus/shared';
import { NotificationType } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import {
  type ReportTargetPreview,
  type ReportTargetProvider,
  ReportTargetRegistry,
} from '../reports/report-targets.registry.js';
import { replyNotFound } from './comment-replies.service.js';
import { CommentTargetRegistry, targetKey } from './comment-targets.registry.js';

const REMOVED_TARGET = 'Yayından kalkmış kayıt';

/**
 * Cevap moderasyonu (TargetType.REPLY). Sahibi: Üye 6
 * Cevap şikayet edilebilir; moderatör reports modülüyle gizler veya geri alır. Önizlemede
 * cevabın yazıldığı kaydın adı ve cevap metni görünür.
 */
@Injectable()
export class CommentRepliesModerationService implements ReportTargetProvider, OnModuleInit {
  readonly type = 'REPLY' as const;

  constructor(
    private readonly prisma: PrismaService,
    private readonly reportTargets: ReportTargetRegistry,
    private readonly commentTargets: CommentTargetRegistry,
    private readonly notifications: NotificationsService,
  ) {}

  onModuleInit(): void {
    this.reportTargets.register(this);
  }

  async preview(ids: string[]): Promise<Map<string, ReportTargetPreview>> {
    if (ids.length === 0) return new Map();
    const rows = await this.prisma.commentReply.findMany({
      where: { id: { in: ids } },
      include: {
        author: { select: { fullName: true } },
        comment: { select: { targetType: true, targetId: true } },
      },
    });
    const targets = await this.commentTargets.resolveMany(
      rows.map((row) => ({
        type: row.comment.targetType as CommentTargetType,
        id: row.comment.targetId,
      })),
    );
    return new Map(
      rows.map((row) => {
        const target = targets.get(targetKey(row.comment.targetType, row.comment.targetId));
        return [
          row.id,
          {
            title: `${target?.title ?? REMOVED_TARGET} · cevap`,
            body: row.body,
            rating: null,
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

  /** Cevabı yayından kaldırır; moderatör kaldırdıysa yazara gerekçesiyle bildirilir */
  async hide(id: string, reason: string, actorId: string | null): Promise<void> {
    const row = await this.prisma.commentReply.update({
      where: { id },
      data: { hiddenAt: new Date(), hiddenReason: reason, hiddenById: actorId },
    });
    if (!actorId) return;
    await this.notifications.notify([row.authorId], {
      type: NotificationType.SYSTEM,
      title: 'Cevabın kaldırıldı',
      body: reason,
      route: null,
    });
  }

  async restore(id: string, _actorId: string): Promise<void> {
    const before = await this.prisma.commentReply.findUnique({ where: { id } });
    if (!before) throw replyNotFound();
    await this.prisma.commentReply.update({
      where: { id },
      data: { hiddenAt: null, hiddenReason: null, hiddenById: null },
    });
    if (!before.hiddenById) return;
    await this.notifications.notify([before.authorId], {
      type: NotificationType.SYSTEM,
      title: 'Cevabın yeniden yayında',
      body: 'Moderatörler cevabını yeniden yayına aldı.',
      route: null,
    });
  }
}
