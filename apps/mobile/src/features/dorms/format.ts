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

/** Kullanıcının yazdığı TL tutarını kuruşa çevirir ("9.000", "9000,50"); geçersizse null */
export function parseTl(text: string): number | null {
  const cleaned = text
    .replace(/\s|TL|₺/gi, '')
    .replace(/\.(?=\d{3}(\D|$))/g, '')
    .replace(',', '.');
  if (!cleaned) return null;
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value <= 0) return null;
  return Math.round(value * 100);
}

/** Kuruşu form kutusuna yazılacak TL'ye çevirir: 900000 → "9000" */
export function kurusToInput(kurus: number | null): string {
  if (kurus === null) return '';
  const tl = kurus / 100;
  return Number.isInteger(tl) ? String(tl) : tl.toFixed(2).replace('.', ',');
}
