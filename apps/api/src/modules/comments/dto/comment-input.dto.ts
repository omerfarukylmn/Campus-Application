import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  COMMENT_RULES,
  COMMENT_SORTS,
  COMMENT_TARGETS,
  type CommentSort,
  type CommentTargetType,
} from '@kampus/shared';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/index.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CommentTargetQueryDto {
  @ApiProperty({ enum: COMMENT_TARGETS, enumName: 'CommentTargetType' })
  @IsIn(COMMENT_TARGETS)
  targetType: CommentTargetType;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  targetId: string;
}

export class ListCommentsQueryDto extends PaginationQueryDto {
  @ApiProperty({ enum: COMMENT_TARGETS, enumName: 'CommentTargetType' })
  @IsIn(COMMENT_TARGETS)
  targetType: CommentTargetType;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  targetId: string;

  @ApiPropertyOptional({
    enum: COMMENT_SORTS,
    enumName: 'CommentSort',
    default: 'new',
    description: 'new: en yeni · helpful: en faydalı · high/low: puana göre',
  })
  @IsOptional()
  @IsIn(COMMENT_SORTS)
  order?: CommentSort;
}

/** Puan, metin ve etiketlerin ortak doğrulaması (oluşturma ve düzenleme) */
class CommentContentDto {
  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    minimum: COMMENT_RULES.RATING_MIN,
    maximum: COMMENT_RULES.RATING_MAX,
    description: 'Etkinlik dışında zorunlu. Düzenlerken null: puanı kaldır (yalnızca etkinlik)',
  })
  @IsOptional()
  @IsInt()
  @Min(COMMENT_RULES.RATING_MIN)
  @Max(COMMENT_RULES.RATING_MAX)
  rating?: number | null;

  @ApiPropertyOptional({
    maxLength: COMMENT_RULES.BODY_MAX,
    description: 'Puan verilmediyse zorunlu',
  })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(COMMENT_RULES.BODY_MAX)
  body?: string;

  @ApiPropertyOptional({
    type: [String],
    maxItems: COMMENT_RULES.TAGS_MAX,
    description: 'packages/shared → COMMENT_TAGS[targetType] içinden',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(COMMENT_RULES.TAGS_MAX)
  @ArrayUnique()
  @IsString({ each: true })
  @Matches(/^[A-Z_]{2,24}$/, { each: true })
  tags?: string[];
}

export class CreateCommentDto extends CommentContentDto {
  @ApiProperty({ enum: COMMENT_TARGETS, enumName: 'CommentTargetType' })
  @IsIn(COMMENT_TARGETS)
  targetType: CommentTargetType;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  targetId: string;
}

export class UpdateCommentDto extends CommentContentDto {}

const ADMIN_STATUSES = ['visible', 'hidden'] as const;

export class AdminListCommentsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: COMMENT_TARGETS, enumName: 'CommentTargetType' })
  @IsOptional()
  @IsIn(COMMENT_TARGETS)
  targetType?: CommentTargetType;

  @ApiPropertyOptional({ format: 'uuid', description: 'Yalnızca bu kaydın yorumları' })
  @IsOptional()
  @IsUUID()
  targetId?: string;

  @ApiPropertyOptional({ enum: ADMIN_STATUSES, description: 'Boşsa hepsi' })
  @IsOptional()
  @IsIn(ADMIN_STATUSES)
  status?: (typeof ADMIN_STATUSES)[number];

  @ApiPropertyOptional({ description: 'Yorum metninde, yazar adında veya e-postasında ara' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(60)
  search?: string;
}

/** Yoruma cevap yaz / cevabı düzenle */
export class ReplyInputDto {
  @ApiProperty({ minLength: COMMENT_RULES.REPLY_MIN, maxLength: COMMENT_RULES.REPLY_MAX })
  @Transform(trim)
  @IsString()
  @Matches(new RegExp(`^[\\s\\S]{${COMMENT_RULES.REPLY_MIN},}$`), {
    message: `Cevap en az ${COMMENT_RULES.REPLY_MIN} karakter olmalı`,
  })
  @MaxLength(COMMENT_RULES.REPLY_MAX, {
    message: `Cevap en fazla ${COMMENT_RULES.REPLY_MAX} karakter olabilir`,
  })
  body: string;
}
