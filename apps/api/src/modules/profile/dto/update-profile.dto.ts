import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  AUTH_RULES,
  CLASS_YEARS,
  type ClassYear,
  INTERESTS,
  type Interest,
  MAX_INTERESTS,
} from '@kampus/shared';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  ValidateIf,
} from 'class-validator';

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'Ayşe Yılmaz' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(AUTH_RULES.FULL_NAME_MIN_LENGTH, AUTH_RULES.FULL_NAME_MAX_LENGTH)
  fullName?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    nullable: true,
    type: String,
    description: 'null: bölümü kaldır',
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsUUID()
  departmentId?: string | null;

  @ApiPropertyOptional({ enum: CLASS_YEARS, nullable: true, type: String })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsIn(CLASS_YEARS)
  classYear?: ClassYear | null;

  @ApiPropertyOptional({ enum: INTERESTS, isArray: true, maxItems: MAX_INTERESTS })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_INTERESTS)
  @ArrayUnique()
  @IsIn(INTERESTS, { each: true })
  interests?: Interest[];
}
