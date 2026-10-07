/**
 * Harita ve turlar. Sahibi: Üye 4
 * Mekan türlerinin değerleri places.prisma → PlaceCategory ile birebir aynıdır.
 */
export const PLACE_CATEGORIES = [
  'FACULTY',
  'LIBRARY',
  'FOOD',
  'TRANSIT',
  'ATM',
  'HEALTH',
  'SPORTS',
  'DORM',
  'OTHER',
] as const;
export type PlaceCategory = (typeof PLACE_CATEGORIES)[number];

export const PLACE_RULES = {
  NAME_MIN: 2,
  NAME_MAX: 80,
  DESCRIPTION_MAX: 1000,
  LOCATION_HINT_MAX: 120,
  HOURS_MAX: 80,
  PHOTOS_MAX: 6,
} as const;

export const TOUR_RULES = {
  TITLE_MIN: 3,
  TITLE_MAX: 60,
  SUMMARY_MAX: 120,
  DESCRIPTION_MAX: 1000,
  STOPS_MIN: 2,
  STOPS_MAX: 15,
  STOP_NOTE_MAX: 300,
  /** Süre girilmezse: yürüme + her durakta bu kadar dakika */
  MINUTES_PER_STOP: 4,
} as const;

/** Haritanın ilk açıldığı yer: Fırat Üniversitesi merkez kampüsü (yaklaşık) */
export const CAMPUS_CENTER = { lat: 38.6786, lng: 39.1955 } as const;

/** Yürüme hızı (metre/dakika) — "yürüyerek 4 dk" hesabı */
export const WALKING_METERS_PER_MINUTE = 80;

export interface LatLng {
  lat: number;
  lng: number;
}

/** İki nokta arasındaki kuş uçuşu mesafe (metre, haversine) */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const R = 6_371_000;
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

/** Noktaları sırayla dolaşan yolun uzunluğu (metre) */
export function routeMeters(points: LatLng[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const next = points[i];
    if (prev && next) total += distanceMeters(prev, next);
  }
  return total;
}

/** Yürüyerek kaç dakika (en az 1) */
export const walkingMinutes = (meters: number) =>
  Math.max(1, Math.round(meters / WALKING_METERS_PER_MINUTE));

/** "300 m" / "2,1 km" */
export function formatDistanceTr(meters: number): string {
  if (meters < 1000) return `${Math.round(meters / 10) * 10} m`;
  return `${(meters / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} km`;
}
