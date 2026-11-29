import { Injectable, type OnModuleInit } from '@nestjs/common';
import { formatDistanceTr } from '@kampus/shared';
import {
  type SearchHit,
  type SearchProvider,
  SearchRegistry,
} from '../search/search-registry.service.js';
import { ToursService } from './tours.service.js';

/** Yayındaki turları aramaya ekler. Sahibi: Üye 4 */
@Injectable()
export class ToursSearchProvider implements SearchProvider, OnModuleInit {
  readonly type = 'TOUR' as const;

  constructor(
    private readonly tours: ToursService,
    private readonly registry: SearchRegistry,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  async search(query: string, limit: number): Promise<{ total: number; items: SearchHit[] }> {
    const { total, items } = await this.tours.search(query, limit);
    return {
      total,
      items: items.map((tour) => ({
        id: tour.id,
        title: tour.title,
        subtitle: `${tour.durationMinutes} dk · ${tour.stopCount} durak · ${formatDistanceTr(tour.distanceMeters)}`,
        route: `/tours/${tour.id}`,
        url: null,
        imageUrl: tour.coverUrl,
      })),
    };
  }
}
