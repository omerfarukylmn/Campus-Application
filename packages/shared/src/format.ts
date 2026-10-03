/**
 * Fiyatlar her yerde kuruş cinsinden tam sayı tutulur (4500 = 45,00 TL).
 * Ekranda göstermek için bu fonksiyonu kullanın; kendi biçimlendiricinizi yazmayın.
 * Tasarımdaki biçim: "45,00 TL", "1.250,00 TL" (aylık: "4.000,00 TL / ay").
 */
export function formatPriceKurus(kurus: number): string {
  const amount = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(kurus / 100);
  return `${amount} TL`;
}

/** Harita işareti gibi dar yerler için kuruşsuz kısa biçim: 750000 → "7.500 TL" */
export function formatPriceShortKurus(kurus: number): string {
  return `${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }).format(kurus / 100)} TL`;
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
