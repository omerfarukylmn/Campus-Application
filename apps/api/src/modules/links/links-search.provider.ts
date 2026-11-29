import { Injectable, type OnModuleInit } from '@nestjs/common';
import { foldSearchText } from '@kampus/shared';
import {
  type SearchHit,
  type SearchProvider,
  SearchRegistry,
} from '../search/search-registry.service.js';
import { LinksService } from './links.service.js';

/** Önemli linkleri aramaya ekler (az sayıda kayıt olduğu için bellekte süzülür). Sahibi: Üye 1 */
@Injectable()
export class LinksSearchProvider implements SearchProvider, OnModuleInit {
  readonly type = 'LINK' as const;

  constructor(
    private readonly links: LinksService,
    private readonly registry: SearchRegistry,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  async search(query: string, limit: number): Promise<{ total: number; items: SearchHit[] }> {
    const matches = (await this.links.findActive()).filter((link) =>
      foldSearchText(link.title).includes(query),
    );
    return {
      total: matches.length,
      items: matches.slice(0, limit).map((link) => ({
        id: link.id,
        title: link.title,
        subtitle: hostOf(link.url),
        route: null,
        url: link.url,
        imageUrl: null,
      })),
    };
  }
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}
