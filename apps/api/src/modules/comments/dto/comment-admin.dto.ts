import { ApiProperty } from '@nestjs/swagger';
import { COMMENT_TARGETS, type CommentTargetType } from '@kampus/shared';
import type { Prisma } from '../../../generated/prisma/client.js';
import type { CommentTarget } from '../comment-targets.registry.js';
import { CommentTargetDto } from './comment.dto.js';

export const commentAdminInclude = {
  author: { select: { id: true, fullName: true, email: true } },
} satisfies Prisma.CommentInclude;

export type CommentAdminRecord = Prisma.CommentGetPayload<{ include: typeof commentAdminInclude }>;

export class CommentAdminAuthorDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  fullName: string;

  @ApiProperty()
  email: string;
}

export class CommentAdminDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ enum: COMMENT_TARGETS, enumName: 'CommentTargetType' })
  targetType: CommentTargetType;

  @ApiProperty({ format: 'uuid' })
  targetId: string;

  @ApiProperty({ type: CommentTargetDto, nullable: true })
  target: CommentTargetDto | null;

  @ApiProperty({ type: Number, nullable: true })
  rating: number | null;

  @ApiProperty()
  body: string;

  @ApiProperty({ type: [String] })
  tags: string[];

  @ApiProperty()
  helpfulCount: number;

  @ApiProperty({ type: CommentAdminAuthorDto })
  author: CommentAdminAuthorDto;

  @ApiProperty({ format: 'date-time' })
  createdAt: string;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  editedAt: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  hiddenAt: string | null;

  @ApiProperty({ type: String, nullable: true })
  hiddenReason: string | null;

  @ApiProperty({ description: 'Şikayet eşiğiyle kendiliğinden gizlendi' })
  autoHidden: boolean;

  @ApiProperty({ description: 'İnceleme bekleyen şikayet sayısı' })
  openReportCount: number;
}

export function toCommentAdminDto(
  row: CommentAdminRecord,
  target: CommentTarget | undefined,
  openReportCount: number,
): CommentAdminDto {
  return {
    id: row.id,
    targetType: row.targetType as CommentTargetType,
    targetId: row.targetId,
    target: target ? { title: target.title, route: target.route } : null,
    rating: row.rating,
    body: row.body,
    tags: row.tags,
    helpfulCount: row.helpfulCount,
    author: row.author,
    createdAt: row.createdAt.toISOString(),
    editedAt: row.editedAt?.toISOString() ?? null,
    hiddenAt: row.hiddenAt?.toISOString() ?? null,
    hiddenReason: row.hiddenReason,
    autoHidden: row.hiddenAt !== null && row.hiddenById === null,
    openReportCount,
  };
}
