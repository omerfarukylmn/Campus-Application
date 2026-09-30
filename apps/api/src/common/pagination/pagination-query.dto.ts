import { ApiPropertyOptional } from '@nestjs/swagger';
import { PAGINATION } from '@kampus/shared';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Matches, Max, Min } from 'class-validator';

/**
 * Liste uç noktalarının ortak sorgu parametreleri: ?page=1&limit=20&sort=-createdAt
 * Modüle özgü filtreler için bu sınıfı genişletin: class ListEventsQueryDto extends PaginationQueryDto {}
 */
export class PaginationQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({
    default: PAGINATION.DEFAULT_LIMIT,
    minimum: 1,
    maximum: PAGINATION.MAX_LIMIT,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(PAGINATION.MAX_LIMIT)
  limit: number = PAGINATION.DEFAULT_LIMIT;

  @ApiPropertyOptional({
    description: 'Alan adı; azalan sıra için başına - koyun',
    example: '-createdAt',
  })
  @IsOptional()
  @Matches(/^-?[a-zA-Z]+$/)
  sort?: string;

  get skip(): number {
    return (this.page - 1) * this.limit;
  }
}

/**
 * ?sort değerini güvenli bir Prisma orderBy nesnesine çevirir.
 * İzin verilmeyen alanlar yok sayılır ve varsayılan sıralama kullanılır.
 */
export function toOrderBy<Field extends string>(
  sort: string | undefined,
  allowed: readonly Field[],
  fallback: Partial<Record<Field, 'asc' | 'desc'>>,
): Partial<Record<Field, 'asc' | 'desc'>> {
  if (!sort) return fallback;
  const direction = sort.startsWith('-') ? 'desc' : 'asc';
  const field = sort.replace(/^-/, '') as Field;
  return allowed.includes(field)
    ? ({ [field]: direction } as Partial<Record<Field, 'asc' | 'desc'>>)
    : fallback;
}
