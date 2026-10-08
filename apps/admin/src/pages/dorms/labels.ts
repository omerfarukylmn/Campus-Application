import { type DormAmenity, formatDateTimeTr, formatPriceKurus } from '@kampus/shared';
import type { DormGender, DormType, RevisionStatus } from './api';

/** Yurt etiketleri — Sahibi: Üye 6 (mobildeki dorms.json ile aynı adlar) */
export const DORM_TYPE_LABELS: Record<DormType, string> = {
  KYK: 'Devlet (KYK)',
  PRIVATE: 'Özel',
};

export const DORM_TYPE_COLORS: Record<DormType, string> = {
  KYK: 'blue',
  PRIVATE: 'default',
};

export const DORM_GENDER_LABELS: Record<DormGender, string> = {
  FEMALE: 'Kız',
  MALE: 'Erkek',
};

export const DORM_AMENITY_LABELS: Record<DormAmenity, string> = {
  WIFI: 'Wi-Fi',
  MEALS: 'Yemek',
  SECURITY: '7/24 güvenlik',
  STUDY_ROOM: 'Etüt odası',
  LAUNDRY: 'Çamaşırhane',
  PRIVATE_BATH: 'Odada banyo',
  SHUTTLE: 'Servis',
  CAFETERIA: 'Kantin',
  GYM: 'Spor salonu',
  HEATING: 'Merkezi ısıtma',
};

export const REVISION_STATUS_LABELS: Record<RevisionStatus, string> = {
  PENDING: 'Onay bekliyor',
  APPROVED: 'Onaylandı',
  REJECTED: 'Reddedildi',
};

export const REVISION_STATUS_COLORS: Record<RevisionStatus, string> = {
  PENDING: 'gold',
  APPROVED: 'green',
  REJECTED: 'red',
};

export const formatDate = (iso: string | null | undefined) => (iso ? formatDateTimeTr(iso) : '—');

export const formatPrice = (kurus: number | null | undefined) =>
  typeof kurus === 'number' ? formatPriceKurus(kurus) : '—';

/** Liste sütunu: "1.000,00 TL – 1.590,00 TL" · bilinmiyorsa "Fiyat için arayın" */
export function formatRange(price: { minKurus: number; maxKurus: number } | null): string {
  if (!price) return 'Fiyat için arayın';
  return price.minKurus === price.maxKurus
    ? formatPriceKurus(price.minKurus)
    : `${formatPriceKurus(price.minKurus)} – ${formatPriceKurus(price.maxKurus)}`;
}

/** TL (form) ↔ kuruş (API) */
export const toKurus = (tl: number | null | undefined) =>
  typeof tl === 'number' && tl > 0 ? Math.round(tl * 100) : null;
export const toTl = (kurus: number | null | undefined) =>
  typeof kurus === 'number' ? kurus / 100 : null;
