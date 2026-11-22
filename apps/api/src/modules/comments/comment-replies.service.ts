import { HttpStatus, Injectable, type OnModuleInit } from '@nestjs/common';
import type { CommentTargetType } from '@kampus/shared';
import {
  AppException,
  type AuthUser,
  ContentModerationService,
  UserLifecycleService,
} from '../../common/index.js';
import { NotificationType } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { ReportsService } from '../reports/reports.service.js';
import { CommentTargetRegistry } from './comment-targets.registry.js';
import { CommentsErrorCode } from './comments.errors.js';
import { commentNotFound } from './comments.service.js';
import {
  type CommentReplyDto,
  replyInclude,
  toReplyDto,
  visibleReplyWhere,
} from './dto/comment.dto.js';

/** Cevaba bildirim giden en fazla eski katılımcı (yorum sahibi hariç) */
const NOTIFY_MAX = 20;
const SNIPPET = 80;
/** Tek istekte dönen en fazla cevap */
const LIST_MAX = 100;

export const replyNotFound = () =>
  new AppException(CommentsErrorCode.REPLY_NOT_FOUND, 'Cevap bulunamadı', HttpStatus.NOT_FOUND);

/**
 * Yorumlara cevap (tek seviye). Sahibi: Üye 6
 * Giriş yapan herkes yayındaki bir yoruma cevap yazar; yorum sahibine ve o yoruma daha önce cevap
 * yazanlara bildirim gider. Kaydın sahibi (etkinliği düzenleyen, işletme sahibi) cevap yazınca
 * "yetkili" rozeti görünür. Gizleme ve şikayet reports modülüyle (TargetType.REPLY) yapılır.
 */
@Injectable()
export class CommentRepliesService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly targets: CommentTargetRegistry,
    private readonly notifications: NotificationsService,
    private readonly reports: ReportsService,
    private readonly lifecycle: UserLifecycleService,
    private readonly moderation: ContentModerationService,
  ) {}

  onModuleInit(): void {
    this.lifecycle.onUserDeleted((userId) => this.removeAllOf(userId));
  }

  /** Bir yorumun yayındaki bütün cevapları (eskiden yeniye) */
  async list(commentId: string, viewer?: AuthUser): Promise<CommentReplyDto[]> {
    const comment = await this.visibleCommentOrThrow(commentId);
    const [rows, target] = await Promise.all([
      this.prisma.commentReply.findMany({
        where: { commentId, ...visibleReplyWhere },
        include: replyInclude,
        orderBy: { createdAt: 'asc' },
        take: LIST_MAX,
      }),
      this.targetOf(comment),
    ]);
    return rows.map((row) => toReplyDto(row, viewer?.id, target?.ownerIds));
  }

  async create(commentId: string, body: string, viewer: AuthUser): Promise<CommentReplyDto> {
    const comment = await this.visibleCommentOrThrow(commentId);
    const target = await this.targetOf(comment);
    if (!target) throw commentNotFound();
    await this.moderation.assertClean([{ field: 'body', place: 'Cevabında', text: body }]);
    const row = await this.prisma.commentReply.create({
      data: { commentId, authorId: viewer.id, body: body.trim() },
      include: replyInclude,
    });

    // Yorumun sahibi ve daha önce cevap yazanlar (yazan hariç)
    const earlier = await this.prisma.commentReply.findMany({
      where: { commentId, ...visibleReplyWhere, authorId: { notIn: [viewer.id] } },
      select: { authorId: true },
      distinct: ['authorId'],
      orderBy: { authorId: 'asc' },
      take: NOTIFY_MAX,
    });
    const recipients = [...new Set([comment.authorId, ...earlier.map((r) => r.authorId)])].filter(
      (id) => id !== viewer.id,
    );
    if (recipients.length > 0) {
      await this.notifications.notify(recipients, {
        type: NotificationType.COMMENT,
        title: `${row.author.fullName} yoruma cevap yazdı`,
        body: `${target.title}: ${snippet(row.body)}`,
        route: target.route,
      });
    }
    return toReplyDto(row, viewer.id, target.ownerIds);
  }

  async update(id: string, body: string, viewer: AuthUser): Promise<CommentReplyDto> {
    const reply = await this.ownOrThrow(id, viewer);
    await this.moderation.assertClean([{ field: 'body', place: 'Cevabında', text: body }]);
    const row = await this.prisma.commentReply.update({
      where: { id },
      data: { body: body.trim(), editedAt: new Date() },
      include: replyInclude,
    });
    const comment = await this.prisma.comment.findUnique({ where: { id: reply.commentId } });
    const target = comment ? await this.targetOf(comment) : undefined;
    return toReplyDto(row, viewer.id, target?.ownerIds);
  }

  async remove(id: string, viewer: AuthUser): Promise<void> {
    await this.ownOrThrow(id, viewer);
    await this.prisma.commentReply.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.reports.closeOpen('REPLY', [id], 'Yazar cevabı sildi.');
  }

  private async visibleCommentOrThrow(id: string) {
    const comment = await this.prisma.comment.findFirst({
      where: { id, deletedAt: null, hiddenAt: null },
    });
    if (!comment) throw commentNotFound();
    return comment;
  }

  private async targetOf(comment: { targetType: string; targetId: string }) {
    const provider = this.targets.get(comment.targetType as CommentTargetType);
    return (await provider?.resolve([comment.targetId]))?.get(comment.targetId);
  }

  private async ownOrThrow(id: string, viewer: AuthUser) {
    const reply = await this.prisma.commentReply.findFirst({ where: { id, deletedAt: null } });
    if (!reply) throw replyNotFound();
    if (reply.authorId !== viewer.id) {
      throw new AppException(
        CommentsErrorCode.REPLY_FORBIDDEN,
        'Yalnızca kendi cevabını değiştirebilirsin',
        HttpStatus.FORBIDDEN,
      );
    }
    return reply;
  }

  /** Hesap silinince cevapları da kaldırılır */
  private async removeAllOf(userId: string): Promise<void> {
    const own = await this.prisma.commentReply.findMany({
      where: { authorId: userId, deletedAt: null },
      select: { id: true },
    });
    if (own.length === 0) return;
    await this.prisma.commentReply.updateMany({
      where: { authorId: userId, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    await this.reports.closeOpen(
      'REPLY',
      own.map((r) => r.id),
      'Yazarın hesabı silindi.',
    );
  }
}

function snippet(body: string): string {
  return body.length > SNIPPET ? `${body.slice(0, SNIPPET - 1)}…` : body;
}
