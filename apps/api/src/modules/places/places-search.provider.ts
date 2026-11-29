import { Injectable, type OnModuleInit } from '@nestjs/common';
import {
  type SearchHit,
  type SearchProvider,
  SearchRegistry,
} from '../search/search-registry.service.js';
import { PLACE_CATEGORY_LABELS, PlacesService } from './places.service.js';

/** Harita noktalarını aramaya ekler; sonuca dokununca harita o noktada açılır. Sahibi: Üye 4 */
@Injectable()
export class PlacesSearchProvider implements SearchProvider, OnModuleInit {
  readonly type = 'PLACE' as const;

  constructor(
    private readonly places: PlacesService,
    private readonly registry: SearchRegistry,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  async search(query: string, limit: number): Promise<{ total: number; items: SearchHit[] }> {
    const { total, items } = await this.places.search(query, limit);
    return {
      total,
      items: items.map((place) => ({
        id: place.id,
        title: place.name,
        subtitle: [PLACE_CATEGORY_LABELS[place.category], place.locationHint]
          .filter(Boolean)
          .join(' · '),
        route: `/map?place=${place.id}`,
        url: null,
        imageUrl: place.photos[0] ?? null,
      })),
    };
  }
}
