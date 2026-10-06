import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SEARCH_RULES, SEARCH_TYPES, type SearchType } from '@kampus/shared';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';

export class SearchQueryDto {
  @ApiProperty({
    example: 'final',
    minLength: SEARCH_RULES.QUERY_MIN,
    maxLength: SEARCH_RULES.QUERY_MAX,
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(SEARCH_RULES.QUERY_MIN, SEARCH_RULES.QUERY_MAX, {
    message: `Arama en az ${SEARCH_RULES.QUERY_MIN} karakter olmalı`,
  })
  q: string;

  @ApiPropertyOptional({ enum: SEARCH_TYPES, enumName: 'SearchType' })
  @IsOptional()
  @IsIn(SEARCH_TYPES)
  type?: SearchType;
}
