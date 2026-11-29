import { Injectable, type OnModuleInit } from '@nestjs/common';
import { formatDateTr } from '@kampus/shared';
import {
  type SearchHit,
  type SearchProvider,
  SearchRegistry,
} from '../search/search-registry.service.js';
import { CampaignsService } from './campaigns.service.js';

/** Geçerli kampanyaları aramaya ekler. Sahibi: Üye 5 */
@Injectable()
export class CampaignsSearchProvider implements SearchProvider, OnModuleInit {
  readonly type = 'CAMPAIGN' as const;

  constructor(
    private readonly campaigns: CampaignsService,
    private readonly registry: SearchRegistry,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  async search(query: string, limit: number): Promise<{ total: number; items: SearchHit[] }> {
    const { total, items } = await this.campaigns.search(query, limit);
    return {
      total,
      items: items.map((campaign) => ({
        id: campaign.id,
        title: `${campaign.business.name} · ${campaign.discountLabel}`,
        subtitle: `${campaign.title} · Son gün ${formatDateTr(campaign.endsAt.toISOString())}`,
        route: `/campaigns/${campaign.id}`,
        url: null,
        imageUrl: campaign.coverUrl ?? campaign.business.logoUrl,
      })),
    };
  }
}
