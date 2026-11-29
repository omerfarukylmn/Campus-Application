import { Injectable, type OnModuleInit } from '@nestjs/common';
import { formatPriceShortKurus } from '@kampus/shared';
import {
  type SearchHit,
  type SearchProvider,
  SearchRegistry,
} from '../search/search-registry.service.js';
import { priceOf } from './dorms.mapper.js';
import { DormsService } from './dorms.service.js';

const TYPE_LABELS = { KYK: 'KYK yurdu', PRIVATE: 'Özel yurt' } as const;
const GENDER_LABELS = { FEMALE: 'Kız', MALE: 'Erkek' } as const;

/** Yurtları aramaya ekler. Sahibi: Üye 6 */
@Injectable()
export class DormsSearchProvider implements SearchProvider, OnModuleInit {
  readonly type = 'DORM' as const;

  constructor(
    private readonly dorms: DormsService,
    private readonly registry: SearchRegistry,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  async search(query: string, limit: number): Promise<{ total: number; items: SearchHit[] }> {
    const [{ total, items }, tariff] = await Promise.all([
      this.dorms.search(query, limit),
      this.dorms.tariff(),
    ]);
    return {
      total,
      items: items.map((dorm) => {
        const { range } = priceOf(dorm, tariff);
        const price = range
          ? range.minKurus === range.maxKurus
            ? `Aylık ${formatPriceShortKurus(range.minKurus)}`
            : `Aylık ${formatPriceShortKurus(range.minKurus)} – ${formatPriceShortKurus(range.maxKurus)}`
          : null;
        return {
          id: dorm.id,
          title: dorm.name,
          subtitle: [`${TYPE_LABELS[dorm.type]} · ${GENDER_LABELS[dorm.gender]}`, price]
            .filter(Boolean)
            .join(' · '),
          route: `/dorms/${dorm.id}`,
          url: null,
          imageUrl: dorm.photos[0] ?? null,
        };
      }),
    };
  }
}
