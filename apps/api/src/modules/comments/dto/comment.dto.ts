import { ApiProperty } from '@nestjs/swagger';
import { COMMENT_TARGETS, type CommentTargetType } from '@kampus/shared';
import type { Prisma } from '../../../generated/prisma/client.js';
import type { CommentTarget } from '../comment-targets.registry.js';

const NOBODY = '00000000-0000-0000-0000-000000000000';

/** Yazarın adı, fotoğrafı, bölümü ve izleyenin "faydalı" oyu */
export function commentInclude(viewerId?: string) {
  return {
    author: {
      select: {
        id: true,
        fullName: true,
        profile: { select: { avatarUrl: true, department: { select: { name: true } } } },
      },
    },
    helpfulVotes: { where: { userId: viewerId ?? NOBODY }, select: { userId: true } },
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

export function toCommentDto(row: CommentRecord, viewerId?: string): CommentDto {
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
    author: {
      id: row.author.id,
      fullName: row.author.fullName,
      avatarUrl: row.author.profile?.avatarUrl ?? null,
      departmentName: row.author.profile?.department?.name ?? null,
    },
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
