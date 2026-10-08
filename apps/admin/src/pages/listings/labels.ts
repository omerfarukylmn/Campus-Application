import { formatDateTimeTr, formatPriceKurus, formatTrMobile } from '@kampus/shared';
import type { ListingAdmin, ListingKind, ListingStatus } from './api';

/** İlan etiketleri — Sahibi: Üye 7 (mobildeki listings.json ile aynı adlar) */
export const LISTING_KIND_LABELS: Record<ListingKind, string> = {
  ITEM: 'Eşya',
  ROOMMATE: 'Ev arkadaşı',
  LOST: 'Kayıp eşya',
};

export const LISTING_KIND_COLORS: Record<ListingKind, string> = {
  ITEM: 'blue',
  ROOMMATE: 'purple',
  LOST: 'orange',
};

export const LISTING_STATUS_LABELS: Record<ListingStatus, string> = {
  ACTIVE: 'Yayında',
  CLOSED: 'Kapandı',
  EXPIRED: 'Süresi doldu',
  REMOVED: 'Kaldırıldı',
};

export const LISTING_STATUS_COLORS: Record<ListingStatus, string> = {
  ACTIVE: 'green',
  CLOSED: 'default',
  EXPIRED: 'gold',
  REMOVED: 'red',
};

export const CONDITION_LABELS: Record<string, string> = {
  NEW: 'Yeni',
  LIKE_NEW: 'Az kullanılmış',
  GOOD: 'İyi durumda',
  FAIR: 'Kullanılmış',
};

export const formatDate = (iso: string | null | undefined) => (iso ? formatDateTimeTr(iso) : '—');

/** "1.250,00 TL", "Ücretsiz", "4.000,00 TL / ay", kayıp eşyada "—" */
export function formatListingPrice(listing: Pick<ListingAdmin, 'kind' | 'priceKurus'>): string {
  if (listing.priceKurus === null) return '—';
  if (listing.priceKurus === 0) return 'Ücretsiz';
  const price = formatPriceKurus(listing.priceKurus);
  return listing.kind === 'ROOMMATE' ? `${price} / ay` : price;
}

/** Kayıp/bulundu, aranan kişi veya eşyanın durumu */
export function listingDetailTag(listing: ListingAdmin): string | null {
  if (listing.lostType) return listing.lostType === 'LOST' ? 'Kayıp' : 'Bulundu';
  if (listing.roommateGender) {
    return { FEMALE: 'Kız', MALE: 'Erkek', ANY: 'Fark etmez' }[listing.roommateGender];
  }
  return listing.condition ? (CONDITION_LABELS[listing.condition] ?? null) : null;
}

export function formatContact(listing: ListingAdmin): string {
  const { contact } = listing;
  const method = { PHONE: 'Telefon', WHATSAPP: 'WhatsApp', EMAIL: 'E-posta' }[contact.method];
  const value =
    contact.method === 'EMAIL'
      ? contact.email
      : contact.phone
        ? formatTrMobile(contact.phone)
        : null;
  return value ? `${method}: ${value}` : method;
}
