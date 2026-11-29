import { formatDateTr } from '@kampus/shared';

/** Kampanya tarihleri — Sahibi: Üye 5 */
export const formatUntil = (iso: string) => formatDateTr(iso);

/** Haritalarda yol tarifi: koordinat varsa ona, yoksa adrese */
export function directionsUrl(business: {
  lat: number | null;
  lng: number | null;
  address: string;
  name: string;
}) {
  const destination =
    business.lat !== null && business.lng !== null
      ? `${business.lat},${business.lng}`
      : `${business.name}, ${business.address}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}
