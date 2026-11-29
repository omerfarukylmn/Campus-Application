/**
 * Fırat Üniversitesi sitelerinin duyuru sayfalarını okuyan ayrıştırıcılar. Sahibi: Üye 1
 *
 * İki farklı site yapısı var:
 * - Bölüm siteleri (https://bilgisayarmf.firat.edu.tr/announcements-all): liste kartı
 *   "news-section-card", ayrıntı "new-section-detail-*". Listede yıl yazmaz ("Cum Eki 2"), yan
 *   sütundaki "Son Duyurular"da tam tarih (02.10.2026) vardır.
 * - Ana site (https://www.firat.edu.tr/tr/page/announcement): "blog-item" kartları, tarih kutusu
 *   ay + gün ("Eki" / "07").
 * Site tasarımı değişebilir: ayrıştırıcı bulamadığı alanı boş bırakır, hata fırlatmaz. Hiç duyuru
 * bulunamazsa servis bunu "okunamadı" olarak kaydeder (panelde görünür).
 */

export interface ParsedListItem {
  sourceId: number;
  url: string;
  title: string;
  summary: string;
  publishedAt: Date;
  imageUrl: string | null;
}

export interface ParsedAttachment {
  name: string;
  url: string;
}

export interface ParsedDetail {
  title: string | null;
  publishedAt: Date | null;
  body: string;
  attachments: ParsedAttachment[];
}

const BODY_MAX = 20_000;
const SUMMARY_MAX = 400;

// ------------------------------------------------------------------ metin yardımcıları

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
  hellip: '…',
  ndash: '–',
  mdash: '—',
  bull: '•',
  middot: '·',
  laquo: '«',
  raquo: '»',
  deg: '°',
  copy: '©',
  Ccedil: 'Ç',
  ccedil: 'ç',
  Ouml: 'Ö',
  ouml: 'ö',
  Uuml: 'Ü',
  uuml: 'ü',
  Scedil: 'Ş',
  scedil: 'ş',
  Gbreve: 'Ğ',
  gbreve: 'ğ',
  Idot: 'İ',
  imath: 'ı',
  inodot: 'ı',
  Acirc: 'Â',
  acirc: 'â',
  Icirc: 'Î',
  icirc: 'î',
  Ucirc: 'Û',
  ucirc: 'û',
  Eacute: 'É',
  eacute: 'é',
};

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === '#') {
      const value =
        code[1] === 'x' || code[1] === 'X'
          ? Number.parseInt(code.slice(2), 16)
          : Number.parseInt(code.slice(1), 10);
      return Number.isFinite(value) && value > 0 && value < 0x110000
        ? String.fromCodePoint(value)
        : match;
    }
    return NAMED_ENTITIES[code] ?? match;
  });
}

/** Etiketsiz tek satır: boşluklar teke iner */
export function inlineText(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

/** HTML gövdesini paragrafları boş satırla ayrılmış düz metne çevirir */
export function htmlToText(html: string): string {
  const text = decodeEntities(
    html
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<li[^>]*>/gi, '\n• ')
      .replace(/<\/(p|div|h[1-6]|li|tr|table|ul|ol|blockquote)>/gi, '\n\n')
      .replace(/<(p|div|h[1-6]|tr|table|ul|ol|blockquote)(\s[^>]*)?>/gi, '\n\n')
      .replace(/<\/t[dh]>/gi, '  ')
      .replace(/<[^>]*>/g, ''),
  );
  return text
    .split('\n')
    .map((line) => line.replace(/[ \t ]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, BODY_MAX);
}

/** Listedeki kısa metin: sondaki "...." kesme işareti tek "…" olur */
function cleanSummary(html: string): string {
  const text = htmlToText(html).replace(/\s*\n+\s*/g, ' ');
  const trimmed = text.replace(/\s*\.{3,}\s*$/, '…').trim();
  return trimmed.length > SUMMARY_MAX ? `${trimmed.slice(0, SUMMARY_MAX - 1).trimEnd()}…` : trimmed;
}

/** Göreli adresi tam adrese çevirir; boşluk ve Türkçe harfleri kodlar */
export function absoluteUrl(href: string, base: string): string | null {
  const raw = decodeEntities(href.trim());
  if (!raw || raw.startsWith('#') || /^(javascript|mailto|tel):/i.test(raw)) return null;
  try {
    const url = new URL(raw, base);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** Gövdedeki bağlantılar (ekler): aynı adres bir kez */
export function extractLinks(html: string, base: string): ParsedAttachment[] {
  const seen = new Set<string>();
  const links: ParsedAttachment[] = [];
  for (const match of html.matchAll(
    /<a\b[^>]*\bhref\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,
  )) {
    const url = absoluteUrl(match[1] ?? '', base);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const text = inlineText(match[2] ?? '');
    const fileName = decodeURIComponent(url.split('/').pop()?.split('?')[0] ?? '');
    links.push({ name: (text || fileName || url).slice(0, 200), url });
  }
  return links;
}

// ------------------------------------------------------------------ tarih

const MONTHS: Record<string, number> = {
  oca: 1,
  jan: 1,
  şub: 2,
  sub: 2,
  feb: 2,
  mar: 3,
  nis: 4,
  apr: 4,
  may: 5,
  haz: 6,
  jun: 6,
  tem: 7,
  jul: 7,
  ağu: 8,
  agu: 8,
  aug: 8,
  eyl: 9,
  sep: 9,
  eki: 10,
  oct: 10,
  kas: 11,
  nov: 11,
  ara: 12,
  dec: 12,
};

/** "Eki", "Ekim", "Şub" → ay numarası */
export function monthOf(name: string): number | null {
  const key = name.trim().toLocaleLowerCase('tr-TR').slice(0, 3);
  return MONTHS[key] ?? null;
}

/** O günün İstanbul saatiyle 12:00'si (Türkiye UTC+3) — saat bilinmeyen tarihler için */
export function istanbulNoon(year: number, month: number, day: number): Date | null {
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 2000 || year > 2100) return null;
  const date = new Date(Date.UTC(year, month - 1, day, 9, 0, 0));
  return date.getUTCDate() === day ? date : null;
}

/** "5.10.2026", "30 .09.2026", "28-09-2026" → tarih */
export function parseNumericDate(text: string): Date | null {
  const match = text.replace(/\s+/g, '').match(/(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
  if (!match) return null;
  return istanbulNoon(Number(match[3]), Number(match[2]), Number(match[1]));
}

/** Yılı yazmayan tarih (Eki 2): bugünden ileri düşüyorsa geçen yıldır */
export function inferDate(month: number, day: number, now: Date): Date | null {
  const year = Number(
    new Intl.DateTimeFormat('en', { timeZone: 'Europe/Istanbul', year: 'numeric' }).format(now),
  );
  const date = istanbulNoon(year, month, day);
  if (!date) return null;
  return date.getTime() > now.getTime() + 2 * 86_400_000
    ? istanbulNoon(year - 1, month, day)
    : date;
}

// ------------------------------------------------------------------ bölüm siteleri

const DETAIL_ID = /\/announcements-detail\/(\d+)/;

/** Bölüm sitesinin duyuru listesi (/announcements-all veya /announcements-all/N) */
export function parseDepartmentList(
  html: string,
  origin: string,
  now = new Date(),
): ParsedListItem[] {
  const anchors = [...html.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => ({
    id: Number(DETAIL_ID.exec(m[1] ?? '')?.[1]),
    body: m[2] ?? '',
  }));

  // Yan sütundaki kartlarda tam tarih var: numara → tarih
  const fullDates = new Map<number, Date>();
  for (const { id, body } of anchors) {
    if (!body.includes('other-news-card-title')) continue;
    const date = parseNumericDate(inlineText(/<span>([\s\S]*?)<\/span>/.exec(body)?.[1] ?? ''));
    if (date && id > 0) fullDates.set(id, date);
  }

  const items: ParsedListItem[] = [];
  const seen = new Set<number>();
  for (const { id, body } of anchors) {
    if (!body.includes('news-section-card-right-title')) continue;
    if (!Number.isFinite(id) || id <= 0 || seen.has(id)) continue;
    const title = inlineText(
      /news-section-card-right-title[^>]*>\s*<p>([\s\S]*?)<\/p>/.exec(body)?.[1] ?? '',
    );
    if (!title) continue;
    const summary = cleanSummary(
      /news-section-card-right-explanation[^>]*>\s*<p>([\s\S]*?)<\/p>/.exec(body)?.[1] ?? '',
    );
    const dayText = inlineText(
      /news-section-card-left-date[^>]*>\s*<p>([\s\S]*?)<\/p>/.exec(body)?.[1] ?? '',
    );
    const publishedAt = fullDates.get(id) ?? listDate(dayText, now);
    if (!publishedAt) continue;
    seen.add(id);
    items.push({
      sourceId: id,
      url: `${origin}/announcements-detail/${id}`,
      title,
      summary,
      publishedAt,
      imageUrl: null,
    });
  }
  return items;
}

/** "Cum Eki 2" → tarih (yıl tahminiyle) */
function listDate(text: string, now: Date): Date | null {
  const match = text.match(/([A-Za-zÇĞİÖŞÜçğıöşü]{3,})\s+(\d{1,2})\s*$/);
  if (!match) return null;
  const month = monthOf(match[1] ?? '');
  return month ? inferDate(month, Number(match[2]), now) : null;
}

/** Bölüm sitesindeki duyuru ayrıntısı (/announcements-detail/<id>) */
export function parseDepartmentDetail(html: string, pageUrl: string): ParsedDetail {
  const date = /new-section-detail-date[^>]*>\s*<p>([\s\S]*?)<\/p>/.exec(html)?.[1];
  const title = /new-section-detail-title[^>]*>\s*<h\d[^>]*>([\s\S]*?)<\/h\d>/.exec(html)?.[1];
  const start = html.search(/class="new-section-detail-explanation"/);
  let bodyHtml = '';
  let filesHtml = '';
  if (start >= 0) {
    const from = html.indexOf('>', start) + 1;
    const filesAt = html.indexOf('id="files"', from);
    const sideAt = html.indexOf('other-news', from);
    const end = [filesAt, sideAt]
      .filter((i) => i > 0)
      .reduce((a, b) => Math.min(a, b), html.length);
    bodyHtml = html.slice(from, end).replace(/<\/div>\s*(<div[^>]*)?$/i, '');
    if (filesAt > 0) filesHtml = html.slice(filesAt, sideAt > filesAt ? sideAt : undefined);
  }
  return {
    title: title ? inlineText(title) || null : null,
    publishedAt: date ? parseNumericDate(inlineText(date)) : null,
    body: htmlToText(bodyHtml),
    attachments: extractLinks(bodyHtml + filesHtml, pageUrl),
  };
}

// ------------------------------------------------------------------ ana site (www.firat.edu.tr)

/** Ana sitenin duyuru listesi (/tr/page/announcement?page=N) */
export function parseUniversityList(
  html: string,
  pageUrl: string,
  now = new Date(),
): ParsedListItem[] {
  const items: ParsedListItem[] = [];
  const seen = new Set<number>();
  for (const block of html.split(/<div class="blog-item">/).slice(1)) {
    const link = /<h3[^>]*class="title"[^>]*>\s*<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/.exec(
      block,
    );
    if (!link) continue;
    const url = absoluteUrl(link[1] ?? '', pageUrl);
    const id = Number(/-(\d+)\/?(?:[?#].*)?$/.exec(url ?? '')?.[1]);
    const title = inlineText(link[2] ?? '');
    if (!url || !Number.isFinite(id) || id <= 0 || !title || seen.has(id)) continue;
    const month = monthOf(/class="month"[^>]*>([\s\S]*?)</.exec(block)?.[1] ?? '');
    const day = Number(inlineText(/class="day"[^>]*>([\s\S]*?)</.exec(block)?.[1] ?? ''));
    const publishedAt = month && day ? inferDate(month, day, now) : null;
    if (!publishedAt) continue;
    const excerpt = /item-excerpt[^>]*>\s*<p>([\s\S]*?)<\/p>/.exec(block)?.[1] ?? '';
    // Yalnızca duyuruya yüklenmiş görsel; sitenin genel süs görselleri (front/images/...) alınmaz
    const image = /<img\b[^>]*\bsrc="([^"]*\/images\/announcement\/[^"]+)"/.exec(block)?.[1];
    seen.add(id);
    items.push({
      sourceId: id,
      url,
      title,
      summary: cleanSummary(excerpt),
      publishedAt,
      imageUrl: image ? absoluteUrl(image, pageUrl) : null,
    });
  }
  return items;
}

/** Ana sitedeki duyuru ayrıntısı (/page/announcement/<ad>-<numara>) */
export function parseUniversityDetail(html: string, pageUrl: string): ParsedDetail {
  const start = html.search(/class="post-content"/);
  let bodyHtml = '';
  let title: string | null = null;
  if (start >= 0) {
    const from = html.indexOf('>', start) + 1;
    const padAt = html.indexOf('class="content-pad"', from);
    bodyHtml = html.slice(from, padAt > 0 ? padAt : undefined);
    const heading = /<h2[^>]*class="title"[^>]*>([\s\S]*?)<\/h2>/.exec(bodyHtml);
    if (heading) {
      title = inlineText(heading[1] ?? '') || null;
      bodyHtml = bodyHtml.replace(heading[0], '');
    }
    bodyHtml = bodyHtml.replace(/(<\/div>\s*)+(<div[^>]*)?$/i, '');
  }
  const updated = /Güncellendiği Tarih:\s*([\d.\-/]+)/.exec(html)?.[1];
  return {
    title,
    publishedAt: updated ? parseNumericDate(updated) : null,
    body: htmlToText(bodyHtml),
    attachments: extractLinks(bodyHtml, pageUrl),
  };
}
