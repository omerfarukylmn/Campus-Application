import { HttpStatus, Injectable, type OnModuleInit } from '@nestjs/common';
import {
  COMMENT_RULES,
  COMMENT_TAGS,
  type CommentSort,
  type CommentTargetType,
  RATING_OPTIONAL_TARGETS,
} from '@kampus/shared';
import {
  AppException,
  type AuthUser,
  ContentModerationService,
  Paginated,
  type PaginationQueryDto,
  UserLifecycleService,
} from '../../common/index.js';
import { Prisma } from '../../generated/prisma/client.js';
import { NotificationType } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { ReportsService } from '../reports/reports.service.js';
import {
  type CommentTarget,
  CommentTargetRegistry,
  targetKey,
} from './comment-targets.registry.js';
import { CommentsErrorCode } from './comments.errors.js';
import type {
  CommentTargetQueryDto,
  CreateCommentDto,
  ListCommentsQueryDto,
  UpdateCommentDto,
} from './dto/comment-input.dto.js';
import {
  type CommentDto,
  commentInclude,
  type CommentSummaryDto,
  type HelpfulDto,
  type MyCommentDto,
  toCommentDto,
  toMyCommentDto,
} from './dto/comment.dto.js';

const ORDER: Record<CommentSort, Prisma.CommentOrderByWithRelationInput[]> = {
  new: [{ createdAt: 'desc' }],
  helpful: [{ helpfulCount: 'desc' }, { createdAt: 'desc' }],
  high: [{ rating: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }],
  low: [{ rating: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }],
};

/** Bildirimde yorumun ilk satırı */
const SNIPPET = 80;

/** Bir kayda ait yayındaki yorumlar */
export const visibleWhere = (targetType: CommentTargetType, targetId: string) =>
  ({ targetType, targetId, deletedAt: null, hiddenAt: null }) satisfies Prisma.CommentWhereInput;

export const commentNotFound = () =>
  new AppException(CommentsErrorCode.COMMENT_NOT_FOUND, 'Yorum bulunamadı', HttpStatus.NOT_FOUND);

/** Diğer modüllerin listelerinde gösterilen kısa puan bilgisi */
export interface RatingSummary {
  average: number | null;
  ratingCount: number;
}

interface CommentContent {
  rating: number | null;
  body: string;
  tags: string[];
}

/**
 * Ortak yorum ve puan. Sahibi: Üye 6
 * Bir kişi bir kayda bir yorum yazar (puan 1–5; etkinlikte isteğe bağlı) ve düzenleyebilir.
 * Yorum yapılabilen kayıt türleri kendi modüllerinde CommentTargetProvider kaydeder; kayıtlı
 * olmayan türe yorum yazılamaz. Diğer modüller ortalama puan için summaries() kullanır.
 */
@Injectable()
export class CommentsService implements OnModuleInit {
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

  async list(query: ListCommentsQueryDto, viewer?: AuthUser): Promise<Paginated<CommentDto>> {
    const where = visibleWhere(query.targetType, query.targetId);
    const [rows, total, ownerIds] = await Promise.all([
      this.prisma.comment.findMany({
        where,
        include: commentInclude(viewer?.id),
        orderBy: ORDER[query.order ?? 'new'],
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.comment.count({ where }),
      this.ownersOf(query.targetType, query.targetId),
    ]);
    return Paginated.of(
      rows.map((row) => toCommentDto(row, viewer?.id, ownerIds)),
      total,
      query,
    );
  }

  /** Kaydın sahipleri (etkinliği düzenleyenler, işletme sahibi): cevaplardaki "yetkili" rozeti */
  async ownersOf(type: CommentTargetType, id: string): Promise<string[]> {
    const target = (await this.targets.get(type)?.resolve([id]))?.get(id);
    return target?.ownerIds ?? [];
  }

  /** Ortalama, yıldız dağılımı ve giriş yapanın kendi yorumu */
  async summary(query: CommentTargetQueryDto, viewer?: AuthUser): Promise<CommentSummaryDto> {
    const where = visibleWhere(query.targetType, query.targetId);
    const [groups, commentCount, mine, ownerIds] = await Promise.all([
      this.prisma.comment.groupBy({
        by: ['rating'],
        where: { ...where, rating: { not: null } },
        _count: { _all: true },
      }),
      this.prisma.comment.count({ where }),
      viewer
        ? this.prisma.comment.findFirst({
            where: {
              targetType: query.targetType,
              targetId: query.targetId,
              authorId: viewer.id,
              deletedAt: null,
            },
            include: commentInclude(viewer.id),
          })
        : null,
      this.ownersOf(query.targetType, query.targetId),
    ]);
    const distribution = [5, 4, 3, 2, 1].map(
      (star) => groups.find((g) => g.rating === star)?._count._all ?? 0,
    );
    const ratingCount = distribution.reduce((sum, count) => sum + count, 0);
    const total = distribution.reduce((sum, count, i) => sum + count * (5 - i), 0);
    return {
      targetType: query.targetType,
      targetId: query.targetId,
      average: ratingCount ? Math.round((total / ratingCount) * 10) / 10 : null,
      ratingCount,
      commentCount,
      distribution,
      myComment: mine ? toCommentDto(mine, viewer?.id, ownerIds) : null,
    };
  }

  /** Listelerde kart başına ortalama puan (yurtlar, mekânlar, yemekler ...) */
  async summaries(type: CommentTargetType, ids: string[]): Promise<Map<string, RatingSummary>> {
    if (ids.length === 0) return new Map();
    const rows = await this.prisma.comment.groupBy({
      by: ['targetId'],
      where: {
        targetType: type,
        targetId: { in: ids },
        deletedAt: null,
        hiddenAt: null,
        rating: { not: null },
      },
      _avg: { rating: true },
      _count: { rating: true },
    });
    return new Map(
      rows.map((row) => [
        row.targetId,
        {
          average: row._avg.rating === null ? null : Math.round(row._avg.rating * 10) / 10,
          ratingCount: row._count.rating,
        },
      ]),
    );
  }

  /** Profil → Yorumlarım: kaldırılanlar da (gerekçesiyle) görünür */
  async mine(query: PaginationQueryDto, viewer: AuthUser): Promise<Paginated<MyCommentDto>> {
    const where: Prisma.CommentWhereInput = { authorId: viewer.id, deletedAt: null };
    const [rows, total] = await Promise.all([
      this.prisma.comment.findMany({
        where,
        include: commentInclude(viewer.id),
        orderBy: { createdAt: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.comment.count({ where }),
    ]);
    const targets = await this.targets.resolveMany(
      rows.map((row) => ({ type: row.targetType as CommentTargetType, id: row.targetId })),
    );
    return Paginated.of(
      rows.map((row) =>
        toMyCommentDto(row, viewer.id, targets.get(targetKey(row.targetType, row.targetId))),
      ),
      total,
      query,
    );
  }

  /** Profil sayfası: bir kullanıcının yayındaki yorumları, hangi kayda yazıldığıyla */
  async byAuthor(
    authorId: string,
    query: PaginationQueryDto,
    viewer: AuthUser,
  ): Promise<Paginated<MyCommentDto>> {
    const where: Prisma.CommentWhereInput = {
      authorId,
      deletedAt: null,
      hiddenAt: null,
      author: { deletedAt: null },
    };
    const [rows, total] = await Promise.all([
      this.prisma.comment.findMany({
        where,
        include: commentInclude(viewer.id),
        orderBy: { createdAt: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.comment.count({ where }),
    ]);
    const targets = await this.targets.resolveMany(
      rows.map((row) => ({ type: row.targetType as CommentTargetType, id: row.targetId })),
    );
    // Yayından kalkmış kayda yazılan yorum profilde gösterilmez
    const items = rows.flatMap((row) => {
      const target = targets.get(targetKey(row.targetType, row.targetId));
      return target ? [toMyCommentDto(row, viewer.id, target)] : [];
    });
    return Paginated.of(items, total, query);
  }

  async create(dto: CreateCommentDto, viewer: AuthUser): Promise<CommentDto> {
    const target = await this.targetOrThrow(dto.targetType, dto.targetId);
    const content = this.validate(dto.targetType, {
      rating: dto.rating ?? null,
      body: dto.body ?? '',
      tags: dto.tags ?? [],
    });
    const key = { targetType: dto.targetType, targetId: dto.targetId, authorId: viewer.id };
    const existing = await this.prisma.comment.findUnique({
      where: { targetType_targetId_authorId: key },
    });
    if (existing && !existing.deletedAt) throw alreadyExists();
    await this.moderation.assertClean([{ field: 'body', place: 'Yorumunda', text: content.body }]);

    let row;
    try {
      row = existing
        ? // Silinmiş yorum yeniden yazılıyor: aynı satır sıfırdan başlar
          await this.prisma.$transaction(async (tx) => {
            await tx.commentHelpfulVote.deleteMany({ where: { commentId: existing.id } });
            return tx.comment.update({
              where: { id: existing.id },
              data: {
                ...content,
                helpfulCount: 0,
                editedAt: null,
                hiddenAt: null,
                hiddenReason: null,
                hiddenById: null,
                deletedAt: null,
                createdAt: new Date(),
              },
              include: commentInclude(viewer.id),
            });
          })
        : await this.prisma.comment.create({
            data: { ...key, ...content },
            include: commentInclude(viewer.id),
          });
    } catch (error) {
      // Aynı kişinin eşzamanlı ikinci isteği
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw alreadyExists();
      }
      throw error;
    }

    const recipients = target.ownerIds.filter((id) => id !== viewer.id);
    await this.notifications.notify(recipients, {
      type: NotificationType.COMMENT,
      title: `${target.title} için yeni yorum`,
      body: `${row.author.fullName}: ${snippet(content)}`,
      route: target.route,
    });
    return toCommentDto(row, viewer.id);
  }

  async update(id: string, dto: UpdateCommentDto, viewer: AuthUser): Promise<CommentDto> {
    const existing = await this.ownOrThrow(id, viewer);
    const content = this.validate(existing.targetType as CommentTargetType, {
      rating: dto.rating === undefined ? existing.rating : dto.rating,
      body: dto.body ?? existing.body,
      tags: dto.tags ?? existing.tags,
    });
    if (dto.body !== undefined) {
      await this.moderation.assertClean([
        { field: 'body', place: 'Yorumunda', text: content.body },
      ]);
    }
    const row = await this.prisma.comment.update({
      where: { id },
      data: { ...content, editedAt: new Date() },
      include: commentInclude(viewer.id),
    });
    return toCommentDto(row, viewer.id);
  }

  async remove(id: string, viewer: AuthUser): Promise<void> {
    await this.ownOrThrow(id, viewer);
    await this.prisma.comment.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.reports.closeOpen('COMMENT', [id], 'Yazar yorumu sildi.');
  }

  /** "Faydalı" oyu ver / geri al; kendi yorumuna oy verilemez */
  async setHelpful(id: string, viewer: AuthUser, helpful: boolean): Promise<HelpfulDto> {
    const comment = await this.prisma.comment.findFirst({
      where: { id, deletedAt: null, hiddenAt: null },
      select: { authorId: true },
    });
    if (!comment) throw commentNotFound();
    if (comment.authorId === viewer.id) {
      throw new AppException(
        CommentsErrorCode.COMMENT_OWN_HELPFUL,
        'Kendi yorumuna oy veremezsin',
        HttpStatus.BAD_REQUEST,
      );
    }
    const vote = { commentId: id, userId: viewer.id };
    if (helpful) {
      try {
        await this.prisma.$transaction(async (tx) => {
          await tx.commentHelpfulVote.create({ data: vote });
          await tx.comment.update({ where: { id }, data: { helpfulCount: { increment: 1 } } });
        });
      } catch (error) {
        // Zaten oy vermiş (çift dokunma)
        const duplicate =
          error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
        if (!duplicate) throw error;
      }
    } else {
      await this.prisma.$transaction(async (tx) => {
        const { count } = await tx.commentHelpfulVote.deleteMany({ where: vote });
        if (count > 0) {
          await tx.comment.update({ where: { id }, data: { helpfulCount: { decrement: 1 } } });
        }
      });
    }
    const fresh = await this.prisma.comment.findUniqueOrThrow({
      where: { id },
      select: { helpfulCount: true },
    });
    return { helpful, helpfulCount: fresh.helpfulCount };
  }

  /** Puan zorunluluğu, metin ve etiket kuralları (packages/shared → COMMENT_RULES) */
  private validate(type: CommentTargetType, content: CommentContent): CommentContent {
    if (content.rating === null && !RATING_OPTIONAL_TARGETS.includes(type)) {
      throw new AppException(
        CommentsErrorCode.COMMENT_RATING_REQUIRED,
        'Puan vermelisin (1–5 yıldız)',
        HttpStatus.BAD_REQUEST,
      );
    }
    const body = content.body.trim();
    if (content.rating === null && body.length < COMMENT_RULES.BODY_MIN) {
      throw new AppException(
        CommentsErrorCode.COMMENT_BODY_REQUIRED,
        'Yorumunu yaz ya da puan ver',
        HttpStatus.BAD_REQUEST,
      );
    }
    const allowed = COMMENT_TAGS[type];
    const invalid = content.tags.filter((tag) => !allowed.includes(tag));
    if (invalid.length > 0) {
      throw new AppException(
        CommentsErrorCode.COMMENT_INVALID_TAG,
        'Geçersiz etiket',
        HttpStatus.BAD_REQUEST,
        invalid,
      );
    }
    return { rating: content.rating, body, tags: [...new Set(content.tags)] };
  }

  private async targetOrThrow(type: CommentTargetType, id: string): Promise<CommentTarget> {
    const provider = this.targets.get(type);
    if (!provider) {
      throw new AppException(
        CommentsErrorCode.COMMENT_TARGET_UNSUPPORTED,
        'Bu kayda henüz yorum yapılamıyor',
        HttpStatus.BAD_REQUEST,
      );
    }
    const target = (await provider.resolve([id])).get(id);
    if (!target) {
      throw new AppException(
        CommentsErrorCode.COMMENT_TARGET_NOT_FOUND,
        'Yorum yapılacak kayıt bulunamadı',
        HttpStatus.NOT_FOUND,
      );
    }
    return target;
  }

  private async ownOrThrow(id: string, viewer: AuthUser) {
    const comment = await this.prisma.comment.findFirst({ where: { id, deletedAt: null } });
    if (!comment) throw commentNotFound();
    if (comment.authorId !== viewer.id) {
      throw new AppException(
        CommentsErrorCode.COMMENT_FORBIDDEN,
        'Yalnızca kendi yorumunu değiştirebilirsin',
        HttpStatus.FORBIDDEN,
      );
    }
    return comment;
  }

  /** Hesap silinince: yorumları kaldırılır, verdiği "faydalı" oyları geri alınır */
  private async removeAllOf(userId: string): Promise<void> {
    const votes = await this.prisma.commentHelpfulVote.findMany({
      where: { userId },
      select: { commentId: true },
    });
    const votedIds = votes.map((v) => v.commentId);
    const own = await this.prisma.comment.findMany({
      where: { authorId: userId, deletedAt: null },
      select: { id: true },
    });
    await this.prisma.$transaction([
      this.prisma.commentHelpfulVote.deleteMany({ where: { userId } }),
      this.prisma.comment.updateMany({
        where: { id: { in: votedIds } },
        data: { helpfulCount: { decrement: 1 } },
      }),
      this.prisma.comment.updateMany({
        where: { authorId: userId, deletedAt: null },
        data: { deletedAt: new Date() },
      }),
    ]);
    await this.reports.closeOpen(
      'COMMENT',
      own.map((c) => c.id),
      'Yazarın hesabı silindi.',
    );
  }
}

const alreadyExists = () =>
  new AppException(
    CommentsErrorCode.COMMENT_ALREADY_EXISTS,
    'Buna zaten yorum yazdın; yorumunu düzenleyebilirsin',
    HttpStatus.CONFLICT,
  );

function snippet(content: CommentContent): string {
  if (!content.body) return `${content.rating ?? 0} yıldız verdi`;
  return content.body.length > SNIPPET ? `${content.body.slice(0, SNIPPET - 1)}…` : content.body;
}
