import { describe, expect, it } from 'vitest';
import { formatTrMobile, normalizeTrMobile, whatsappUrl } from './listings.js';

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
});
