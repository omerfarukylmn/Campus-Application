import type { PaginationMeta } from '@kampus/shared';
import type { PaginationQueryDto } from './pagination-query.dto.js';

/**
 * Servisler liste döndürürken bunu kullanır; ResponseInterceptor bunu
 * { data: items, meta: { page, limit, total } } şekline çevirir.
 */
export class Paginated<T> {
  readonly items: T[];
  readonly meta: PaginationMeta;

  constructor(items: T[], meta: PaginationMeta) {
    this.items = items;
    this.meta = meta;
  }

  static of<T>(items: T[], total: number, query: PaginationQueryDto): Paginated<T> {
    return new Paginated(items, { page: query.page, limit: query.limit, total });
  }
}
