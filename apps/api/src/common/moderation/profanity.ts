/**
 * Kelime listesiyle hızlı küfür kontrolü — Sahibi: Üye 2
 * İlk katmandır: anında ve ücretsiz çalışır. Yanlış alarm vermemesi için yalnızca anlamı açık
 * kelimeler listededir; "sik sik" (sık sık), "canım sıktı", "sıkıcı", "götürdüm", "fahiş fiyat"
 * gibi masum yazımlar engellenmez. Belirsiz kalanları ikinci katman (yapay zekâ) değerlendirir.
 *
 * Yakalanan yazımlar: büyük/küçük harf, harf tekrarı (orospuuu), rakamla yazım (s1ktir, 4mk),
 * harf aralarına boşluk/nokta koyma (a m k, o.r.o.s.p.u).
 */

/** Kelimenin tamamı bu olmalı */
const EXACT = [
  'amk',
  'amq',
  'aq',
  'amına',
  'amina',
  'amını',
  'göt',
  'oç',
  'pust',
  'sikerim',
  'sikeyim',
  'sikiyim',
  'sikim',
  'sikimi',
  'sikimin',
  'sikik',
  'sikem',
  'sikecem',
  'sikicem',
  'sikmek',
  'cunt',
];

/** Kelime bununla başlıyorsa (ekli hâlleri de yakalanır: orospunun, piçler ...) */
const PREFIX = [
  'amınakoy',
  'aminakoy',
  'amcık',
  'amcik',
  'avradını',
  'avradini',
  'dalyarak',
  'fahişe',
  'fahise',
  'gavat',
  'gerizekalı',
  'gerizekali',
  'götveren',
  'götlek',
  'götoş',
  'hasiktir',
  'ibne',
  'kahpe',
  'kaltak',
  'orospu',
  'orosbu',
  'oruspu',
  'pezevenk',
  'pezeveng',
  'piç',
  'puşt',
  'serefsiz',
  'şerefsiz',
  'sikiş',
  'siktiğ',
  'siktir',
  'sürtük',
  'surtuk',
  'taşak',
  'tasak',
  'yarak',
  'yarrağ',
  'yarram',
  'yavşak',
  'yavsak',
  // İngilizce
  'asshole',
  'bastard',
  'bitch',
  'dickhead',
  'fuck',
  'motherfuck',
  'shit',
  'slut',
  'whore',
];

/**
 * Kelimenin içinde geçiyorsa (bitişik yazılmış söz öbekleri: "anasınısikeyim").
 * Yalnızca başka kelimenin içinde geçmeyenler: "yarak" burada olamaz (kayarak, sayarak, duyarak).
 */
const CONTAINS = ['orospu', 'sikeyim', 'pezevenk', 'amcık', 'fuck'];

/** Rakam ve sembolle yazılmış harfler: s1ktir → siktir, 4mk → amk */
const LEET: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '@': 'a',
  $: 's',
  '€': 'e',
};

/** Tekrarlanan harfleri teke indirir: orospuuuu → orospu, yarrak → yarak */
const squeeze = (word: string) => word.replace(/(.)\1+/gu, '$1');

const EXACT_SET = new Set(EXACT.map(squeeze));
const PREFIXES = PREFIX.map(squeeze);
const PARTS = CONTAINS.map(squeeze);

interface Token {
  text: string;
  start: number;
  end: number;
}

const TOKEN = /[\p{L}\p{N}@$€]+/gu;
/** Harf aralarına boşluk/nokta konarak yazılmış en fazla bu kadar parça birleştirilir */
const JOIN_MAX = 12;

/** Bir kelimenin karşılaştırılacak biçimleri (Türkçe ve İngilizce küçük harf: SIKTIR → siktir) */
function forms(raw: string): string[] {
  const out = new Set<string>();
  for (const lower of [raw.toLocaleLowerCase('tr-TR'), raw.toLowerCase()]) {
    const leet = /\p{L}/u.test(lower) ? [...lower].map((ch) => LEET[ch] ?? ch).join('') : lower;
    out.add(squeeze(leet));
  }
  return [...out];
}

function isProfane(raw: string): boolean {
  return forms(raw).some(
    (word) =>
      EXACT_SET.has(word) ||
      PREFIXES.some((prefix) => word.startsWith(prefix)) ||
      PARTS.some((part) => word.includes(part)),
  );
}

/**
 * Metindeki ilk küfürlü ifadeyi yazıldığı gibi döner (ör. "s1ktir", "a m k"); temizse null.
 */
export function findProfanity(text: string): string | null {
  const tokens: Token[] = [];
  for (const match of text.matchAll(TOKEN)) {
    const start = match.index ?? 0;
    tokens.push({ text: match[0], start, end: start + match[0].length });
  }

  for (const token of tokens) {
    if (isProfane(token.text)) return token.text;
  }

  // "a m k", "o.r.o.s.p.u": art arda gelen 1–2 harflik parçaları birleştirip yeniden bak
  for (let i = 0; i < tokens.length; i += 1) {
    if ([...tokens[i].text].length > 2) continue;
    let joined = tokens[i].text;
    for (let j = i + 1; j < tokens.length && j - i < JOIN_MAX; j += 1) {
      if ([...tokens[j].text].length > 2) break;
      joined += tokens[j].text;
      if (isProfane(joined)) return text.slice(tokens[i].start, tokens[j].end);
    }
  }
  return null;
}
