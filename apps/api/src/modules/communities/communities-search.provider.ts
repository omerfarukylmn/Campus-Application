import { Injectable, type OnModuleInit } from '@nestjs/common';
import {
  type SearchHit,
  type SearchProvider,
  SearchRegistry,
} from '../search/search-registry.service.js';
import { CommunitiesService } from './communities.service.js';
import { COMMUNITY_CATEGORY_LABELS } from './community-labels.js';

/** Toplulukları aramaya ekler. Sahibi: Üye 3 */
@Injectable()
export class CommunitiesSearchProvider implements SearchProvider, OnModuleInit {
  readonly type = 'COMMUNITY' as const;

  constructor(
    private readonly communities: CommunitiesService,
    private readonly registry: SearchRegistry,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  async search(query: string, limit: number): Promise<{ total: number; items: SearchHit[] }> {
    const { total, items } = await this.communities.search(query, limit);
    return {
      total,
      items: items.map((community) => ({
        id: community.id,
        title: community.name,
        subtitle: `${COMMUNITY_CATEGORY_LABELS[community.category]} · ${community._count.followers} takipçi`,
        route: `/communities/${community.id}`,
        url: null,
        imageUrl: community.logoUrl,
      })),
    };
  }
}
