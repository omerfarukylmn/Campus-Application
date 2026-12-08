/**
 * Türkiye telefon numarası kuralları — Sahibi: Üye 2
 * API (DTO ve servisler) ve mobil formlar aynı fonksiyonları kullanır; "00000", "05000000000",
 * "0532 111 11 11" gibi uydurma numaralar iki tarafta da reddedilir.
 *
 * Kaynak: BTK numaralandırma planı (Wikipedia "Telephone numbers in Turkey" özeti).
 * Numara taşımada operatör değişse de kod değişmez, bu yüzden yalnızca kullanılan kodlara bakılır.
 */

/**
 * Cep telefonu operatör kodları (0 ve 5'ten sonraki iki hane):
 * Türk Telekom 501–507 ve 550–559, Netgsm 510, Turkcell 516, 530–539 ve 561, Vodafone 540–549.
 */
const MOBILE_CODE = /^5(0[1-7]|1[06]|3\d|4\d|5\d|61)$/;

/** Sabit hat alan kodları (0'dan sonraki üç hane) */
const AREA_CODES = new Set(
  (
    '212 216 222 224 226 228 232 236 242 246 248 252 256 258 262 264 266 272 274 276 282 284 286 288 ' +
    '312 318 322 324 326 328 332 338 342 344 346 348 352 354 356 358 362 364 366 368 370 372 374 376 ' +
    '378 380 382 384 386 388 392 412 414 416 422 424 426 428 432 434 436 438 442 446 452 454 456 458 ' +
    '462 464 466 472 474 476 478 482 484 486 488'
  ).split(' '),
);

/** Kurumsal numaralar: 0850 (her yerden aynı ücret), 0800 (ücretsiz hat) */
const SERVICE_CODES = new Set(['850', '800']);

/** Abone numarası (son 7 hane) uydurma mı: hepsi aynı rakam ya da 1234567 gibi sıralı */
function looksFake(subscriber: string): boolean {
  if (/^(\d)\1{6}$/.test(subscriber)) return true;
  return ['1234567', '2345678', '3456789', '0123456', '9876543', '7654321'].includes(subscriber);
}

export type TrPhoneKind = 'MOBILE' | 'LANDLINE' | 'SERVICE' | 'CALL_CENTER';

export interface TrPhone {
  kind: TrPhoneKind;
  /** Rakamlardan oluşan ulusal biçim: 05324182764, 04242370000, 4441234 */
  national: string;
}

/**
 * Yazılan numarayı çözer; Türkiye numarası değilse ya da uydurmaysa null.
 * Boşluk, tire, parantez ve +90 serbesttir; harf ya da başka işaret varsa geçersizdir.
 */
export function parseTrPhone(input: string): TrPhone | null {
  const raw = input.trim();
  if (!/^\+?[\d\s()-]+$/.test(raw)) return null;
  let d = raw.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('90')) d = d.slice(2);
  else if (d.length === 13 && d.startsWith('900')) d = d.slice(3);

  // Çağrı merkezi: 444 12 34 (alan kodu almaz; başına 0 yazılmış olabilir)
  if ((d.length === 7 && d.startsWith('444')) || (d.length === 8 && d.startsWith('0444'))) {
    const n = d.slice(-7);
    return /^(\d)\1{3}$/.test(n.slice(3)) ? null : { kind: 'CALL_CENTER', national: n };
  }

  if (d.length === 10) d = `0${d}`;
  if (d.length !== 11 || !d.startsWith('0')) return null;
  const code = d.slice(1, 4);
  const subscriber = d.slice(4);
  if (looksFake(subscriber)) return null;

  if (MOBILE_CODE.test(code)) return { kind: 'MOBILE', national: d };
  // Sabit hat ve kurumsal numaralarda abone numarası 0 ya da 1 ile başlamaz
  if (/^[01]/.test(subscriber)) return null;
  if (AREA_CODES.has(code)) return { kind: 'LANDLINE', national: d };
  if (SERVICE_CODES.has(code)) return { kind: 'SERVICE', national: d };
  return null;
}

/** Cep telefonu, sabit hat, 0850/0800 ya da 444: ulusal biçim (04242370000); geçersizse null */
export function normalizeTrPhone(input: string): string | null {
  return parseTrPhone(input)?.national ?? null;
}

/** Yalnızca cep telefonu: "0532 418 27 64" → 05324182764; sabit hat ya da uydurmaysa null */
export function normalizeTrMobile(input: string): string | null {
  const phone = parseTrPhone(input);
  return phone?.kind === 'MOBILE' ? phone.national : null;
}

/** 05324182764 → "0532 418 27 64", 4441234 → "444 12 34" (çözülemeyen numara olduğu gibi kalır) */
export function formatTrPhone(phone: string): string {
  const d = phone.replace(/\D/g, '');
  if (d.length === 7 && d.startsWith('444')) return `444 ${d.slice(3, 5)} ${d.slice(5)}`;
  if (d.length !== 11) return phone;
  return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7, 9)} ${d.slice(9)}`;
}

/** Eski ad; formatTrPhone ile aynı */
export const formatTrMobile = formatTrPhone;

function group11(d: string): string {
  return [d.slice(0, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)].filter(Boolean).join(' ');
}

/**
 * Yazarken cep telefonu maskesi: yalnızca rakam, en fazla 11 hane (0532 418 27 64).
 * İkinci hane 5 olmak zorunda: "00000" ya da "0424…" yazılamaz. "+90 532…" ya da "532…"
 * yapıştırılırsa başına 0 konur.
 */
export function formatTrMobileInput(input: string): string {
  let d = input.replace(/\D/g, '');
  if (d.length > 2 && d.startsWith('90')) d = d.slice(2);
  if (d.startsWith('5')) d = `0${d}`;
  // "+90" yazılırken ilk iki hane 9 ve 0 olabilir; başka bir başlangıç yazılamaz
  if (!d.startsWith('0')) return d === '9' || d === '90' ? d : '';
  if (d.length > 1 && d[1] !== '5') d = '0';
  return group11(d.slice(0, 11));
}

/**
 * Yazarken genel telefon maskesi (işletme, yurt, mekân): 0424 237 00 00, 0532 418 27 64 ya da
 * 444 12 34. Rakam dışı karakterler atılır, ikinci hane 0 olamaz ("00000" yazılamaz).
 */
export function formatTrPhoneInput(input: string): string {
  let d = input.replace(/\D/g, '');
  if (d.length > 2 && d.startsWith('90')) d = d.slice(2);
  if (d.startsWith('0444')) d = d.slice(1);
  if (d.startsWith('444')) {
    d = d.slice(0, 7);
    return [d.slice(0, 3), d.slice(3, 5), d.slice(5, 7)].filter(Boolean).join(' ');
  }
  if (/^[2-58]/.test(d)) d = `0${d}`;
  if (!d.startsWith('0')) return d === '9' || d === '90' ? d : '';
  if (d.length > 1 && !/[2-58]/.test(d[1] ?? '')) d = '0';
  return group11(d.slice(0, 11));
}

/** WhatsApp bağlantısı: wa.me uluslararası numara ister (905324182764) */
export function whatsappUrl(phone: string, text?: string): string {
  const d = phone.replace(/\D/g, '').replace(/^0/, '');
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/90${d}${query}`;
}
