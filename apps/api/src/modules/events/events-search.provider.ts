import { Injectable, type OnModuleInit } from '@nestjs/common';
import { formatDateTimeTr } from '@kampus/shared';
import {
  type SearchHit,
  type SearchProvider,
  SearchRegistry,
} from '../search/search-registry.service.js';
import { EventsService } from './events.service.js';

/** Yaklaşan etkinlikleri aramaya ekler. Sahibi: Üye 3 */
@Injectable()
export class EventsSearchProvider implements SearchProvider, OnModuleInit {
  readonly type = 'EVENT' as const;

  constructor(
    private readonly events: EventsService,
    private readonly registry: SearchRegistry,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  async search(query: string, limit: number): Promise<{ total: number; items: SearchHit[] }> {
    const { total, items } = await this.events.search(query, limit);
    return {
      total,
      items: items.map((event) => ({
        id: event.id,
        title: event.title,
        subtitle: `${formatDateTimeTr(event.startsAt.toISOString())} · ${event.location}`,
        route: `/events/${event.id}`,
        url: null,
        imageUrl: event.coverUrl,
      })),
    };
  }
}
