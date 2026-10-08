import { formatPriceKurus, formatPriceShortKurus } from '@kampus/shared';
import type { TFunction } from 'i18next';
import type { Tone } from '@/components/ui';
import type { ListingSummary } from './api';

/** Kartta ve detayda fiyat: "1.250 TL", "Ücretsiz", "4.000 TL / ay"; kayıp eşyada yok */
export function listingPrice(
  listing: Pick<ListingSummary, 'kind' | 'priceKurus'>,
  t: TFunction,
  long = false,
): string | null {
  if (listing.priceKurus === null) return null;
  if (listing.priceKurus === 0) return t('listings.free');
  const price = long
    ? formatPriceKurus(listing.priceKurus)
    : formatPriceShortKurus(listing.priceKurus);
  return listing.kind === 'ROOMMATE' ? t('listings.perMonth', { price }) : price;
}

/** Kartın köşesindeki rozet: kayıp/bulundu, ev arkadaşında aranan kişi, ücretsiz eşya */
export function listingTag(
  listing: Pick<ListingSummary, 'kind' | 'lostType' | 'roommateGender' | 'priceKurus'>,
  t: TFunction,
): { label: string; tone: Tone } | null {
  if (listing.lostType) {
    return {
      label: t(`listings.lostTypes.${listing.lostType}`),
      tone: listing.lostType === 'LOST' ? 'danger' : 'success',
    };
  }
  if (listing.roommateGender) {
    return { label: t(`listings.roommateGenders.${listing.roommateGender}`), tone: 'neutral' };
  }
  if (listing.kind === 'ITEM' && listing.priceKurus === 0) {
    return { label: t('listings.free'), tone: 'tertiary' };
  }
  return null;
}
