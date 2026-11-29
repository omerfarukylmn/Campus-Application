import { ApiProperty } from '@nestjs/swagger';
import { COMMENT_RULES, COMMENT_TARGETS, type CommentTargetType } from '@kampus/shared';
import type { Prisma } from '../../../generated/prisma/client.js';
import type { CommentTarget } from '../comment-targets.registry.js';

const NOBODY = '00000000-0000-0000-0000-000000000000';

const authorSelect = {
  select: {
    id: true,
    fullName: true,
    profile: { select: { avatarUrl: true, department: { select: { name: true } } } },
  },
} as const;

/** Yayındaki cevaplar (gizlenen ve silinenler görünmez) */
export const visibleReplyWhere = {
  deletedAt: null,
  hiddenAt: null,
} satisfies Prisma.CommentReplyWhereInput;

export const replyInclude = { author: authorSelect } satisfies Prisma.CommentReplyInclude;
export type ReplyRecord = Prisma.CommentReplyGetPayload<{ include: typeof replyInclude }>;

/** Yazarın adı, fotoğrafı, bölümü, izleyenin "faydalı" oyu ve ilk cevaplar */
export function commentInclude(viewerId?: string) {
  return {
    author: authorSelect,
    helpfulVotes: { where: { userId: viewerId ?? NOBODY }, select: { userId: true } },
    replies: {
      where: visibleReplyWhere,
      include: replyInclude,
      orderBy: { createdAt: 'asc' },
      take: COMMENT_RULES.REPLIES_INCLUDED,
    },
    _count: { select: { replies: { where: visibleReplyWhere } } },
  } satisfies Prisma.CommentInclude;
}

export type CommentRecord = Prisma.CommentGetPayload<{
  include: ReturnType<typeof commentInclude>;
}>;

export class CommentAuthorDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Zeynep Kara' })
  fullName: string;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'Bilgisayar Mühendisliği' })
  departmentName: string | null;
}

/** Yoruma yazılan cevap (tek seviye) */
export class CommentReplyDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  commentId: string;

  @ApiProperty({ example: 'Teşekkürler, bir sonraki etkinlikte salonu büyüteceğiz.' })
  body: string;

  @ApiProperty({ description: 'İzleyenin kendi cevabı mı' })
  mine: boolean;

  @ApiProperty({
    description: 'Yazan, yorumun yapıldığı kaydın sahibi mi (etkinliği düzenleyen, işletme sahibi)',
  })
  official: boolean;

  @ApiProperty()
  edited: boolean;

  @ApiProperty({ format: 'date-time' })
  createdAt: string;

  @ApiProperty({ type: CommentAuthorDto })
  author: CommentAuthorDto;
}

export class CommentDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ enum: COMMENT_TARGETS, enumName: 'CommentTargetType' })
  targetType: CommentTargetType;

  @ApiProperty({ format: 'uuid' })
  targetId: string;

  @ApiProperty({ type: Number, nullable: true, minimum: 1, maximum: 5 })
  rating: number | null;

  @ApiProperty({ example: 'Amfi 2 çabuk doluyor, erken gelmenizi öneririm.' })
  body: string;

  @ApiProperty({ type: [String], example: ['CONTENT', 'SPEAKERS'] })
  tags: string[];

  @ApiProperty({ example: 12 })
  helpfulCount: number;

  @ApiProperty({ description: 'İzleyen "faydalı" dedi mi' })
  helpful: boolean;

  @ApiProperty({ description: 'İzleyenin kendi yorumu mu' })
  mine: boolean;

  @ApiProperty()
  edited: boolean;

  @ApiProperty({ description: 'Moderatör kaldırdı (yalnızca yazar görür)' })
  hidden: boolean;

  @ApiProperty({ format: 'date-time' })
  createdAt: string;

  @ApiProperty({ type: CommentAuthorDto })
  author: CommentAuthorDto;

  @ApiProperty({ example: 2, description: 'Yayındaki cevap sayısı' })
  replyCount: number;

  @ApiProperty({
    type: [CommentReplyDto],
    description: 'Eskiden yeniye ilk cevaplar (en fazla 20); fazlası GET /comments/:id/replies',
  })
  replies: CommentReplyDto[];
}

export class CommentSummaryDto {
  @ApiProperty({ enum: COMMENT_TARGETS, enumName: 'CommentTargetType' })
  targetType: CommentTargetType;

  @ApiProperty({ format: 'uuid' })
  targetId: string;

  @ApiProperty({ type: Number, nullable: true, example: 4.4, description: 'Puan yoksa boş' })
  average: number | null;

  @ApiProperty({ description: 'Puan veren yorum sayısı', example: 92 })
  ratingCount: number;

  @ApiProperty({ description: 'Yayındaki bütün yorumlar', example: 96 })
  commentCount: number;

  @ApiProperty({
    type: [Number],
    description: '5, 4, 3, 2, 1 yıldız sırasıyla yorum sayıları',
    example: [58, 24, 10, 5, 3],
  })
  distribution: number[];

  @ApiProperty({ type: CommentDto, nullable: true, description: 'Giriş yapanın bu kayda yorumu' })
  myComment: CommentDto | null;
}

export class CommentTargetDto {
  @ApiProperty({ example: 'Yapay Zekâ ve Kariyer Söyleşisi' })
  title: string;

  @ApiProperty({ example: '/events/3f1c…' })
  route: string;
}

/** "Yorumlarım": hangi kayda yazıldığı ve kaldırıldıysa gerekçesi */
export class MyCommentDto extends CommentDto {
  @ApiProperty({
    type: CommentTargetDto,
    nullable: true,
    description: 'Kayıt yayından kalktıysa boş',
  })
  target: CommentTargetDto | null;

  @ApiProperty({ type: String, nullable: true })
  hiddenReason: string | null;
}

export class HelpfulDto {
  @ApiProperty()
  helpful: boolean;

  @ApiProperty({ example: 13 })
  helpfulCount: number;
}

function toAuthorDto(author: ReplyRecord['author']): CommentAuthorDto {
  return {
    id: author.id,
    fullName: author.fullName,
    avatarUrl: author.profile?.avatarUrl ?? null,
    departmentName: author.profile?.department?.name ?? null,
  };
}

export function toReplyDto(
  row: ReplyRecord,
  viewerId?: string,
  ownerIds: readonly string[] = [],
): CommentReplyDto {
  return {
    id: row.id,
    commentId: row.commentId,
    body: row.body,
    mine: viewerId !== undefined && row.authorId === viewerId,
    official: ownerIds.includes(row.authorId),
    edited: row.editedAt !== null,
    createdAt: row.createdAt.toISOString(),
    author: toAuthorDto(row.author),
  };
}

/** ownerIds: kaydın sahipleri; cevaplarda "yetkili" rozeti için (bilinmiyorsa boş) */
export function toCommentDto(
  row: CommentRecord,
  viewerId?: string,
  ownerIds: readonly string[] = [],
): CommentDto {
  return {
    id: row.id,
    targetType: row.targetType as CommentTargetType,
    targetId: row.targetId,
    rating: row.rating,
    body: row.body,
    tags: row.tags,
    helpfulCount: row.helpfulCount,
    helpful: row.helpfulVotes.length > 0,
    mine: viewerId !== undefined && row.authorId === viewerId,
    edited: row.editedAt !== null,
    hidden: row.hiddenAt !== null,
    createdAt: row.createdAt.toISOString(),
    author: toAuthorDto(row.author),
    replyCount: row._count.replies,
    replies: row.replies.map((reply) => toReplyDto(reply, viewerId, ownerIds)),
  };
}

export function toMyCommentDto(
  row: CommentRecord,
  viewerId: string,
  target: CommentTarget | undefined,
): MyCommentDto {
  return {
    ...toCommentDto(row, viewerId),
    target: target ? { title: target.title, route: target.route } : null,
    hiddenReason: row.hiddenReason,
  };
}
