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

/**
 * Formda yazılan TL tutarını kuruşa çevirir: "1.250" → 125000, "9000,50" → 900050, "45 TL" → 4500.
 * Geçersiz, boş ya da negatifse null; allowZero false iken 0 da null (ücretsiz olamayan fiyatlar).
 */
export function parseTlToKurus(text: string, allowZero = false): number | null {
  const cleaned = text
    .replace(/\s|TL|₺/gi, '')
    .replace(/\.(?=\d{3}(\D|$))/g, '')
    .replace(',', '.');
  if (!cleaned) return null;
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value < 0 || (!allowZero && value === 0)) return null;
  return Math.round(value * 100);
}

/** Kuruşu form kutusuna yazılacak TL'ye çevirir: 900000 → "9000", 900050 → "9000,50" */
export function kurusToTlInput(kurus: number | null): string {
  if (kurus === null) return '';
  const tl = kurus / 100;
  return Number.isInteger(tl) ? String(tl) : tl.toFixed(2).replace('.', ',');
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

/** ISO 8601 (UTC) tarihini İstanbul saatiyle yalnızca gün olarak gösterir: "22 Kas 2026" */
export function formatDateTr(iso: string): string {
  return new Intl.DateTimeFormat('tr-TR', {
    timeZone: 'Europe/Istanbul',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));
}

const istanbulDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Istanbul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** İstanbul takvimine göre iki an arasındaki gün farkı (bugün 0, dün 1) */
function calendarDaysBetween(earlier: Date, later: Date): number {
  const toUtcMidnight = (date: Date) => Date.parse(`${istanbulDay.format(date)}T00:00:00Z`);
  return Math.round((toUtcMidnight(later) - toUtcMidnight(earlier)) / 86_400_000);
}

/**
 * Bildirim ve duyuru listeleri için göreli zaman (İstanbul saatiyle):
 *   "Şimdi", "5 dk önce", "3 saat önce", "Dün", "20 Kas", "20 Kas 2025"
 * short: true → "5 dk", "3 sa" (dar satırlar için)
 */
export function formatRelativeTr(
  iso: string,
  options: { now?: Date; short?: boolean } = {},
): string {
  const now = options.now ?? new Date();
  const date = new Date(iso);
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);

  if (minutes < 1) return 'Şimdi';
  if (minutes < 60) return options.short ? `${minutes} dk` : `${minutes} dk önce`;
  const days = calendarDaysBetween(date, now);
  if (minutes < 24 * 60 && days === 0) {
    const hours = Math.floor(minutes / 60);
    return options.short ? `${hours} sa` : `${hours} saat önce`;
  }
  if (days === 1) return 'Dün';

  const sameYear = istanbulDay.format(date).slice(0, 4) === istanbulDay.format(now).slice(0, 4);
  return new Intl.DateTimeFormat('tr-TR', {
    timeZone: 'Europe/Istanbul',
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(date);
}
