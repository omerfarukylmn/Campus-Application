import { foldSearchText, type IsoDate } from '@kampus/shared';
import {
  decodeEntities,
  htmlToText,
  monthOf,
  parseNumericDate,
} from '../announcements/firat-html.js';
import { isValidYmd, istanbulYmd } from './menu-dates.js';

/**
 * Üniversite Evi (https://unievi.firat.edu.tr/tr) anasayfasındaki "Günün Menüsü" kutusunu okur.
 * Sahibi: Üye 5
 *
 * Kutu şöyle görünür (Ekim 2026):
 *   Günün Menüsü
 *   16 Ekim 2026 Cuma
 *   BİBER DOLMASI
 *   M.ÇORBA
 *   İRMİK HELVASI
 *   YOĞURT
 * Yemek adları büyük harfle ve bazen kısaltmayla yazılır; katalogdaki biçime ("Mercimek çorbası")
 * çevrilir. Site tasarımı değişirse ayrıştırıcı null döner, hata fırlatmaz (servis bunu loglar).
 */
/** Üniversite Evi anasayfası: "Günün Menüsü" kutusu buradadır */
export const UNIEVI_URL = 'https://unievi.firat.edu.tr/tr';

export interface DailyMenu {
  date: IsoDate;
  /** Sitedeki sırayla, katalog biçiminde ("Biber dolması") */
  dishes: string[];
}

/** Bir öğünde en fazla yemek (panel ve CSV ile aynı sınır) */
export const DAILY_MENU_MAX = 6;
const HEADING = /g[üu]n[üu]n(?:\s|<[^>]*>)+men[üu]s[üu]/i;
/** Başlıktan sonra okunan en fazla HTML (kutunun dışına taşmasın) */
const CHUNK_MAX = 8000;
const NAME_MAX = 60;
const DATE_IN_HTML = /\d{1,2}\s+[A-Za-zÇĞİÖŞÜçğıöşü]+\s+\d{4}|\d{1,2}[./-]\d{1,2}[./-]\d{4}/;
const WORDS_MAX = 6;

/** Sık kullanılan kısaltmalar (katlanmış biçimde eşleşir: "m.corba", "k. fasulye") */
const ABBREVIATIONS: [RegExp, string][] = [
  [/^m\. ?corba(si)?$/, 'Mercimek çorbası'],
  [/^e\. ?corba(si)?$/, 'Ezogelin çorbası'],
  [/^y\. ?corba(si)?$/, 'Yayla çorbası'],
  [/^d\. ?corba(si)?$/, 'Domates çorbası'],
  [/^t\. ?corba(si)?$/, 'Tarhana çorbası'],
  [/^k\. ?fasulye$/, 'Kuru fasulye'],
  [/^b\. ?pilav(i)?$/, 'Bulgur pilavı'],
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

export function parseDailyMenu(html: string): DailyMenu | null {
  const decoded = decodeEntities(html);
  // "Günün Menüsü" yazısı sayfada birden çok yerde geçebilir (menü bağlantısı, başlık etiketi);
  // tarih ve yemek okunabilen ilk kutu alınır
  const heading = new RegExp(HEADING.source, 'gi');
  for (const match of decoded.matchAll(heading)) {
    const menu = parseBox(decoded.slice(match.index, match.index + CHUNK_MAX));
    if (menu) return menu;
  }
  return null;
}

/** Başlıktan başlayan HTML parçasından tarihi ve yemekleri okur */
function parseBox(html: string): DailyMenu | null {
  let chunk = html;
  // Kutunun sonu: tarihten sonraki ilk </section> veya <footer> (başlık ayrı bir bölümde olabilir)
  const dateAt = Math.max(0, chunk.search(DATE_IN_HTML));
  const end = chunk.slice(dateAt).search(/<\/section>|<footer/i);
  if (end >= 0) chunk = chunk.slice(0, dateAt + end);

  // Yan yana bağlantılar ("ABS", "Takvim", "OBS") tek satırda birleşmesin: her biri ayrı satır
  chunk = chunk.replace(/<a\b/gi, '<br><a').replace(/<\/a>/gi, '</a><br>');
  const lines = htmlToText(chunk)
    .split('\n')
    .map((line) => line.replace(/^[•\-–*\s]+/, '').trim())
    .filter(Boolean);
  // Tarih başlığın hemen altındadır
  const dateIndex = lines.slice(0, 4).findIndex((line) => dateOf(line) !== null);
  if (dateIndex < 0) return null;
  const date = dateOf(lines[dateIndex] ?? '');
  if (!date) return null;

  const dishes: string[] = [];
  for (const line of lines.slice(dateIndex + 1)) {
    const parts = line.split(/\s*,\s*|\s+[-–]\s+/).filter(Boolean);
    if (!parts.every(isDishText)) break;
    for (const part of parts) {
      const name = normalizeDishName(part);
      if (name && !dishes.some((d) => foldSearchText(d) === foldSearchText(name))) {
        dishes.push(name);
      }
    }
    if (dishes.length >= DAILY_MENU_MAX) break;
  }
  return dishes.length > 0 ? { date, dishes: dishes.slice(0, DAILY_MENU_MAX) } : null;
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
  const lower = text.toLocaleLowerCase('tr-TR');
  return lower.charAt(0).toLocaleUpperCase('tr-TR') + lower.slice(1);
}
