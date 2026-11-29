import { Injectable, type OnModuleInit } from '@nestjs/common';
import { formatPriceShortKurus } from '@kampus/shared';
import {
  type SearchHit,
  type SearchProvider,
  SearchRegistry,
} from '../search/search-registry.service.js';
import { ListingsService } from './listings.service.js';

const KIND_LABELS = { ITEM: 'Eşya', ROOMMATE: 'Ev arkadaşı', LOST: 'Kayıp eşya' } as const;
const LOST_LABELS = { LOST: 'Kayıp', FOUND: 'Bulundu' } as const;

/** Yayındaki ilanları aramaya ekler. Sahibi: Üye 7 */
@Injectable()
export class ListingsSearchProvider implements SearchProvider, OnModuleInit {
  readonly type = 'LISTING' as const;

  constructor(
    private readonly listings: ListingsService,
    private readonly registry: SearchRegistry,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  async search(query: string, limit: number): Promise<{ total: number; items: SearchHit[] }> {
    const { total, items } = await this.listings.search(query, limit);
    return {
      total,
      items: items.map((listing) => {
        const price =
          listing.priceKurus === null
            ? null
            : listing.priceKurus === 0
              ? 'Ücretsiz'
              : `${formatPriceShortKurus(listing.priceKurus)}${listing.kind === 'ROOMMATE' ? ' / ay' : ''}`;
        return {
          id: listing.id,
          title: listing.title,
          subtitle: [
            listing.lostType ? LOST_LABELS[listing.lostType] : KIND_LABELS[listing.kind],
            price,
            listing.location,
          ]
            .filter(Boolean)
            .join(' · '),
          route: `/listings/${listing.id}`,
          url: null,
          imageUrl: listing.photos[0] ?? null,
        };
      }),
    };
  }
}
