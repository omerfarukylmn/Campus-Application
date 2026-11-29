/**
 * Arama kuralları ve Türkçe duyarsız metin sadeleştirme. Sahibi: Üye 1
 * Aranabilen her kayıt yazılırken `searchText = foldSearchText(...)` saklar; sorgu da aynı fonksiyondan
 * geçirilir. Böylece "sinav" yazan "Sınav", "ogrenci" yazan "Öğrenci" sonucunu bulur.
 */
export const SEARCH_RULES = {
  QUERY_MIN: 2,
  QUERY_MAX: 60,
  /** "Tümü" görünümünde her gruptan gelen sonuç */
  GROUP_LIMIT: 5,
  /** Tek türe süzüldüğünde gelen sonuç */
  TYPE_LIMIT: 30,
} as const;

/** Aramada çıkan kayıt türleri; mobildeki sekmeler ve gruplar bu sırayla gösterilir. */
export const SEARCH_TYPES = [
  'EVENT',
  'COMMUNITY',
  'PLACE',
  'ANNOUNCEMENT',
  'LISTING',
  'DORM',
  'CAMPAIGN',
  'TOUR',
  'LINK',
] as const;
export type SearchType = (typeof SEARCH_TYPES)[number];

const FOLD: Record<string, string> = {
  ç: 'c',
  Ç: 'c',
  ğ: 'g',
  Ğ: 'g',
  ı: 'i',
  I: 'i',
  İ: 'i',
  ö: 'o',
  Ö: 'o',
  ş: 's',
  Ş: 's',
  ü: 'u',
  Ü: 'u',
  â: 'a',
  Â: 'a',
  î: 'i',
  Î: 'i',
  û: 'u',
  Û: 'u',
};

/**
 * Küçük harfe çevirir ve Türkçe harfleri sadeleştirir. Her karakter yine tek karaktere döner
 * (metnin uzunluğu korunur), bu yüzden eşleşmenin yeri asıl metinde vurgulanabilir.
 */
export function foldSearchText(text: string): string {
  let out = '';
  for (const char of text) {
    const folded = FOLD[char];
    if (folded) {
      out += folded;
      continue;
    }
    const lower = char.toLowerCase();
    out += lower.length === char.length ? lower : char;
  }
  return out;
}

/** Sorgunun metindeki yeri ([başlangıç, bitiş]); yoksa null. Arama sonucunda vurgulamak için. */
export function findMatch(text: string, query: string): [number, number] | null {
  const needle = foldSearchText(query.trim());
  if (!needle) return null;
  const start = foldSearchText(text).indexOf(needle);
  return start < 0 ? null : [start, start + needle.length];
}
