/**
 * Fiyatlar her yerde kuruş cinsinden tam sayı tutulur (4500 = 45,00 TL).
 * Ekranda göstermek için bu fonksiyonu kullanın; kendi biçimlendiricinizi yazmayın.
 */
export function formatPriceKurus(kurus: number): string {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    minimumFractionDigits: 2,
  }).format(kurus / 100);
}

/** ISO 8601 (UTC) tarihini İstanbul saatiyle "22 Kas 2026 17:00" biçiminde gösterir. */
export function formatDateTimeTr(iso: string): string {
  return new Intl.DateTimeFormat('tr-TR', {
    timeZone: 'Europe/Istanbul',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}
