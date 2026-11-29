import { Injectable, type OnModuleInit } from '@nestjs/common';
import { formatDateTr } from '@kampus/shared';
import {
  type SearchHit,
  type SearchProvider,
  SearchRegistry,
} from '../search/search-registry.service.js';
import { AnnouncementsService } from './announcements.service.js';

/** Yayındaki duyuruları aramaya ekler. Sahibi: Üye 1 */
@Injectable()
export class AnnouncementsSearchProvider implements SearchProvider, OnModuleInit {
  readonly type = 'ANNOUNCEMENT' as const;

  constructor(
    private readonly announcements: AnnouncementsService,
    private readonly registry: SearchRegistry,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  async search(query: string, limit: number): Promise<{ total: number; items: SearchHit[] }> {
    const { total, items } = await this.announcements.search(query, limit);
    return {
      total,
      items: items.map((announcement) => ({
        id: announcement.id,
        title: announcement.title,
        subtitle: announcement.publishedAt
          ? `${announcement.unit} · ${formatDateTr(announcement.publishedAt.toISOString())}`
          : announcement.unit,
        route: `/announcements/${announcement.id}`,
        url: null,
        imageUrl: null,
      })),
    };
  }
}
