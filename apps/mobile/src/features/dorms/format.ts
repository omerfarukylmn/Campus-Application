import { formatDistanceTr, formatPriceShortKurus } from '@kampus/shared';
import type { DormSummary } from './api';

/** "1.000 TL – 1.590 TL" · tek fiyatsa "9.000 TL" · bilinmiyorsa null ("Fiyat için arayın") */
export function priceRangeLabel(price: DormSummary['price']): string | null {
  if (!price) return null;
  return price.minKurus === price.maxKurus
    ? formatPriceShortKurus(price.minKurus)
    : `${formatPriceShortKurus(price.minKurus)} – ${formatPriceShortKurus(price.maxKurus)}`;
}

/** Kampüs merkezine uzaklık: "600 m" · "1,1 km" */
export function campusDistance(meters: number): string {
  return formatDistanceTr(meters);
}
