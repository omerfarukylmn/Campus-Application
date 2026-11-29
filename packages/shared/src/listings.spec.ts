import { describe, expect, it } from 'vitest';
import { formatTrMobile, formatTrMobileInput, normalizeTrMobile, whatsappUrl } from './listings.js';

describe('ilan telefon yardımcıları', () => {
  it('farklı yazımları 05xx biçimine çevirir', () => {
    expect(normalizeTrMobile('0532 418 27 64')).toBe('05324182764');
    expect(normalizeTrMobile('532-418-2764')).toBe('05324182764');
    expect(normalizeTrMobile('+90 (532) 418 27 64')).toBe('05324182764');
    expect(normalizeTrMobile('0424 237 00 00')).toBeNull();
    expect(normalizeTrMobile('123')).toBeNull();
  });

  it('okunur biçim ve WhatsApp bağlantısı', () => {
    expect(formatTrMobile('05324182764')).toBe('0532 418 27 64');
    expect(whatsappUrl('05324182764', 'Merhaba')).toBe('https://wa.me/905324182764?text=Merhaba');
  });

  it('yazarken en fazla 11 haneye izin verir ve biçimler', () => {
    expect(formatTrMobileInput('0532')).toBe('0532');
    expect(formatTrMobileInput('05324')).toBe('0532 4');
    expect(formatTrMobileInput('053241827645555')).toBe('0532 418 27 64');
    expect(formatTrMobileInput('0532 418 27 64 1')).toBe('0532 418 27 64');
    expect(formatTrMobileInput('+90 (532) 418 27 64')).toBe('0532 418 27 64');
    expect(formatTrMobileInput('5324182764')).toBe('0532 418 27 64');
    expect(formatTrMobileInput('abc')).toBe('');
    expect(formatTrMobileInput('9')).toBe('9');
    // Maske çıktısı her zaman normalizeTrMobile'dan geçer (tamamlanmışsa)
    expect(normalizeTrMobile(formatTrMobileInput('+905324182764999'))).toBe('05324182764');
  });
});
