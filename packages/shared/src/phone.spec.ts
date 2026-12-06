import { describe, expect, it } from 'vitest';
import {
  formatTrPhone,
  formatTrPhoneInput,
  formatTrMobileInput,
  normalizeTrMobile,
  normalizeTrPhone,
  parseTrPhone,
} from './phone.js';

describe('telefon numarası doğrulama', () => {
  it.each([
    ['0532 418 27 64', '05324182764'],
    ['+90 505 312 45 67', '05053124567'],
    ['(0544) 321 09 87', '05443210987'],
    ['0561 222 33 44', '05612223344'],
  ])('cep telefonunu kabul eder: %s', (input, national) => {
    expect(normalizeTrMobile(input)).toBe(national);
    expect(parseTrPhone(input)?.kind).toBe('MOBILE');
  });

  it.each([
    '00000',
    '0000 000 00 00',
    '05000000000', // 500 kullanılmayan kod
    '0532 000 00 00', // abone numarası hep aynı rakam
    '0555 555 55 55',
    '0532 123 45 67', // sıralı uydurma
    '0520 418 27 64', // olmayan operatör kodu
    '0532 418 27 6', // eksik hane
    '0532 418 27 644', // fazla hane
    'Girme',
    'yok',
    '0532 41a 27 64',
    '',
  ])('uydurma ya da hatalı numarayı reddeder: "%s"', (input) => {
    expect(normalizeTrMobile(input)).toBeNull();
    expect(normalizeTrPhone(input)).toBeNull();
  });

  it('sabit hat, 0850 ve 444 numaralarını genel kontrolde kabul eder', () => {
    expect(parseTrPhone('(0424) 237 00 00')).toEqual({ kind: 'LANDLINE', national: '04242370000' });
    expect(normalizeTrPhone('0212 555 12 34')).toBe('02125551234');
    expect(parseTrPhone('0850 222 12 34')?.kind).toBe('SERVICE');
    expect(normalizeTrPhone('444 12 34')).toBe('4441234');
    expect(normalizeTrPhone('0444 12 34')).toBe('4441234');
  });

  it("olmayan alan kodunu, 0/1 ile başlayan sabit hattı ve 444 0000'ı reddeder", () => {
    expect(normalizeTrPhone('0299 237 00 00')).toBeNull();
    expect(normalizeTrPhone('0424 037 00 00')).toBeNull();
    expect(normalizeTrPhone('0424 222 22 22')).toBeNull();
    expect(normalizeTrPhone('444 00 00')).toBeNull();
  });

  it('cep telefonu kontrolü sabit hattı kabul etmez', () => {
    expect(normalizeTrMobile('0424 237 00 00')).toBeNull();
  });

  it('okunur biçim', () => {
    expect(formatTrPhone('04242370000')).toBe('0424 237 00 00');
    expect(formatTrPhone('4441234')).toBe('444 12 34');
  });
});

describe('telefon maskeleri', () => {
  it('cep maskesi: ikinci hane 5 değilse yazılamaz', () => {
    expect(formatTrMobileInput('00000')).toBe('0');
    expect(formatTrMobileInput('0424')).toBe('0');
    expect(formatTrMobileInput('Girme')).toBe('');
    expect(formatTrMobileInput('05324182764999')).toBe('0532 418 27 64');
    expect(formatTrMobileInput('+90 532 418 27 64')).toBe('0532 418 27 64');
  });

  it('genel maske: sabit hat, cep ve 444', () => {
    expect(formatTrPhoneInput('00000')).toBe('0');
    expect(formatTrPhoneInput('4242370000')).toBe('0424 237 00 00');
    expect(formatTrPhoneInput('(0424) 237 00 00 99')).toBe('0424 237 00 00');
    expect(formatTrPhoneInput('4441234')).toBe('444 12 34');
    expect(formatTrPhoneInput('0850 222 12 34')).toBe('0850 222 12 34');
    expect(formatTrPhoneInput('+90 532 418 27 64')).toBe('0532 418 27 64');
    expect(formatTrPhoneInput('Girme')).toBe('');
    expect(formatTrPhoneInput('1234')).toBe('');
  });

  it('genel maske: 444 harf harf yazılabilir', () => {
    let value = '';
    for (const ch of '4441234') value = formatTrPhoneInput(value + ch);
    expect(value).toBe('444 12 34');
    value = '';
    for (const ch of '04242370000') value = formatTrPhoneInput(value + ch);
    expect(value).toBe('0424 237 00 00');
    value = '';
    for (const ch of '+905324182764') value = formatTrMobileInput(value + ch);
    expect(value).toBe('0532 418 27 64');
  });
});
