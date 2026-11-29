import type { PlaceCategory } from './api';

/** Harita noktası türleri — Sahibi: Üye 4 */
export const PLACE_CATEGORY_LABELS: Record<PlaceCategory, string> = {
  FACULTY: 'Fakülte',
  LIBRARY: 'Kütüphane',
  FOOD: 'Yemek',
  TRANSIT: 'Ulaşım',
  ATM: 'ATM',
  HEALTH: 'Sağlık',
  SPORTS: 'Spor',
  DORM: 'Yurt',
  OTHER: 'Diğer',
};

export const PLACE_CATEGORY_COLORS: Record<PlaceCategory, string> = {
  FACULTY: 'blue',
  LIBRARY: 'purple',
  FOOD: 'orange',
  TRANSIT: 'green',
  ATM: 'geekblue',
  HEALTH: 'red',
  SPORTS: 'cyan',
  DORM: 'default',
  OTHER: 'default',
};

/** Google Haritalar'dan kopyalanan "38.6775, 39.1975" yazısını enlem/boylama çevirir */
export function parseLatLng(text: string): { lat: number; lng: number } | null {
  const match = text.trim().match(/^(-?\d{1,2}(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:[.,]\d+)?)$/);
  if (!match?.[1] || !match[2]) return null;
  const lat = Number(match[1].replace(',', '.'));
  const lng = Number(match[2].replace(',', '.'));
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

export const mapUrl = (lat: number, lng: number) =>
  `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
