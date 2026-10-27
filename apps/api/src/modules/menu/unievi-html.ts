import { foldSearchText, type IsoDate } from '@kampus/shared';
import {
  decodeEntities,
  htmlToText,
  monthOf,
  parseNumericDate,
} from '../announcements/firat-html.js';
import { isValidYmd, istanbulYmd } from './menu-dates.js';

/**
 * Üniversite Evi (https://unievi.firat.edu.tr/tr) anasayfasındaki menü kutusunu okur. Sahibi: Üye 5
 *
 * 20 Ekim 2026'dan beri kutu haftalıktır (pazartesi–cuma); bugünün yanında "Bugün" yazar:
 *   Haftalık Menü
 *   19 Ekim 2026, Pazartesi        ← h4
 *   ETLİ TAZE FASULYE              ← her yemek ayrı paragraf
 *   PİRİNÇ PİLAVI
 *   MERCİMEK ÇORBA
 *   YOĞURT
 *   20 Ekim 2026, Salı Bugün
 *   ...
 * Daha önce yalnızca "Günün Menüsü" (tek gün) vardı; iki biçim de okunur.
 * Yemek adları büyük harfle ve bazen kısaltmayla yazılır; katalogdaki biçime ("Mercimek çorbası")
 * çevrilir. Site tasarımı değişirse ayrıştırıcı boş döner, hata fırlatmaz (servis bunu loglar).
 */
/** Üniversite Evi anasayfası: menü kutusu buradadır */
export const UNIEVI_URL = 'https://unievi.firat.edu.tr/tr';

export interface DailyMenu {
  date: IsoDate;
  /** Sitedeki sırayla, katalog biçiminde ("Biber dolması") */
  dishes: string[];
}

/** Bir öğünde en fazla yemek (panel ve CSV ile aynı sınır) */
export const DAILY_MENU_MAX = 6;
/** "Haftalık Menü" ya da (eski) "Günün Menüsü" başlığı */
const HEADING = /(?:haftal[ıi]k|g[üu]n[üu]n)(?:\s|<[^>]*>)+men[üu](?:s[üu])?/i;
/** Başlıktan sonra okunan en fazla HTML (haftalık kutu beş gün tutar) */
const CHUNK_MAX = 24000;
const NAME_MAX = 60;
const WORDS_MAX = 6;
/** Bir haftada en fazla gün */
const DAYS_MAX = 7;

/** Sık kullanılan kısaltmalar (katlanmış biçimde eşleşir: "m.corba", "k. fasulye") */
const ABBREVIATIONS: [RegExp, string][] = [
  [/^m\. ?corba(si)?$/, 'Mercimek çorbası'],
  [/^e\. ?corba(si)?$/, 'Ezogelin çorbası'],
  [/^y\. ?corba(si)?$/, 'Yayla çorbası'],
  [/^d\. ?corba(si)?$/, 'Domates çorbası'],
  [/^t\. ?corba(si)?$/, 'Tarhana çorbası'],
  [/^k\. ?fasulye$/, 'Kuru fasulye'],
  [/^b\. ?pilav(i)?$/, 'Bulgur pilavı'],
  [/^t\. ?helva(si)?$/, 'Tahin helvası'],
  [/^p\. ?pilav(i)?$/, 'Pirinç pilavı'],
];

/**
 * Sayfada yemek sanılmaması gereken kısa yazılar. Menü kutusunun hemen altında hizmet bağlantıları
 * (EBYS, ABS, Takvim, OBS, Uzaktan Eğitim, E-posta) ve "Üniversiteden Haberler" başlığı gelir.
 */
const NOT_DISHES = new Set([
  'ebys',
  'abs',
  'obs',
  'takvim',
  'uzaktan egitim',
  'e-posta',
  'eposta',
  'universiteden haberler',
  'haberler',
  'duyurular',
  'tumu',
  'devami',
  'detay',
  'menu',
  'aylik yemek menusu',
]);

/**
 * Menü kutusundaki günleri tarih sırasıyla döndürür (haftalık kutuda beş gün, eski kutuda bir gün).
 * Kutu bulunamazsa boş dizi.
 */
export function parseMenus(html: string): DailyMenu[] {
  const decoded = decodeEntities(html);
  // Başlık sayfada birden çok yerde geçebilir (menü bağlantısı, başlık etiketi);
  // tarih ve yemek okunabilen ilk kutu alınır
  const heading = new RegExp(HEADING.source, 'gi');
  for (const match of decoded.matchAll(heading)) {
    const days = parseBox(decoded.slice(match.index, match.index + CHUNK_MAX));
    if (days.length > 0) return days.sort((a, b) => a.date.localeCompare(b.date));
  }
  return [];
}

/** Tek gün gereken yerler için: kutudaki ilk gün */
export function parseDailyMenu(html: string): DailyMenu | null {
  return parseMenus(html)[0] ?? null;
}

/** Tarih satırının yanında ya da altında duran, yemek olmayan sözcükler */
const DAY_WORDS = new Set([
  'bugun',
  'yarin',
  'pazartesi',
  'sali',
  'carsamba',
  'persembe',
  'cuma',
  'cumartesi',
  'pazar',
]);

/** Başlıktan başlayan HTML parçasından günleri ve yemeklerini okur */
function parseBox(html: string): DailyMenu[] {
  let chunk = html;
  const footer = chunk.search(/<footer/i);
  if (footer >= 0) chunk = chunk.slice(0, footer);
  // Yan yana bağlantılar ("ABS", "Takvim", "OBS") tek satırda birleşmesin: her biri ayrı satır
  chunk = chunk.replace(/<a\b/gi, '<br><a').replace(/<\/a>/gi, '</a><br>');
  const lines = htmlToText(chunk)
    .split('\n')
    .map((line) => line.replace(/^[•\-–*\s]+/, '').trim())
    .filter(Boolean);

  const days: DailyMenu[] = [];
  let current: DailyMenu | null = null;
  let beforeFirstDate = 0;
  for (const line of lines) {
    const date = dateOf(line);
    if (date) {
      if (days.length >= DAYS_MAX) break;
      current = days.find((d) => d.date === date) ?? null;
      if (!current) {
        current = { date, dishes: [] };
        days.push(current);
      }
      continue;
    }
    // İlk tarih başlığın hemen altındadır; bulunamazsa bu kutu değildir
    if (!current) {
      if (++beforeFirstDate > 3) break;
      continue;
    }
    if (DAY_WORDS.has(foldSearchText(line))) continue;
    const parts = line.split(/\s*,\s*|\s+[-–]\s+/).filter(Boolean);
    // Yemek olmayan ilk yazı kutunun sonudur (hizmet bağlantıları, başka bölümün başlığı)
    if (!parts.every(isDishText)) break;
    for (const part of parts) {
      const name = normalizeDishName(part);
      if (
        name &&
        current.dishes.length < DAILY_MENU_MAX &&
        !current.dishes.some((d) => foldSearchText(d) === foldSearchText(name))
      ) {
        current.dishes.push(name);
      }
    }
  }
  return days.filter((d) => d.dishes.length > 0);
}

/** "16 Ekim 2026 Cuma" veya "16.10.2026" → "2026-10-16" */
export function dateOf(line: string): IsoDate | null {
  const named = /(\d{1,2})\s+([A-Za-zÇĞİÖŞÜçğıöşü]+)\s+(\d{4})/.exec(line);
  if (named) {
    const month = monthOf(named[2] ?? '');
    if (month) {
      const ymd = `${named[3]}-${String(month).padStart(2, '0')}-${(named[1] ?? '').padStart(2, '0')}`;
      if (isValidYmd(ymd)) return ymd;
    }
  }
  const numeric = parseNumericDate(line);
  return numeric ? istanbulYmd(numeric) : null;
}

/** Yemek adı gibi duruyor mu: kısa, adres ve sayı içermeyen, birkaç kelimelik yazı */
function isDishText(text: string): boolean {
  const name = stripCalories(text);
  if (!name || name.length > NAME_MAX) return false;
  if (/https?:|www\.|@|\d/.test(name)) return false;
  if (name.split(/\s+/).length > WORDS_MAX) return false;
  if (NOT_DISHES.has(foldSearchText(name))) return false;
  return /\p{L}{2,}/u.test(name);
}

/** "350 kcal", "(350 KCAL)" gibi kalori eklerini atar */
function stripCalories(text: string): string {
  return text
    .replace(/\(?\s*\d+\s*k?cal\s*\)?/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * "BİBER DOLMASI" → "Biber dolması", "M.ÇORBA" → "Mercimek çorbası".
 * Katalogdaki adlar cümle düzenindedir (yalnız ilk harf büyük).
 */
export function normalizeDishName(raw: string): string {
  const text = stripCalories(raw)
    .replace(/\.(?=\S)/g, '. ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return '';
  const folded = foldSearchText(text);
  const known = ABBREVIATIONS.find(([pattern]) => pattern.test(folded));
  if (known) return known[1];
  // Menüde "MERCİMEK ÇORBA" diye yazılır; katalogda "Mercimek çorbası"
  const lower = text.toLocaleLowerCase('tr-TR').replace(/(\S) çorba$/, '$1 çorbası');
  return lower.charAt(0).toLocaleUpperCase('tr-TR') + lower.slice(1);
}
