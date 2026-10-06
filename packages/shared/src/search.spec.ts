import { describe, expect, it } from 'vitest';
import { findMatch, foldSearchText } from './search.js';

describe('foldSearchText', () => {
  it('Türkçe harfleri sadeleştirir ve küçültür', () => {
    expect(foldSearchText('Sınav Programı ÖĞRENCİ İşleri Çağ')).toBe(
      'sinav programi ogrenci isleri cag',
    );
  });

  it('metnin uzunluğunu korur', () => {
    const text = 'İİ Iı Şeker 🎉 KYK';
    expect(foldSearchText(text)).toHaveLength(text.length);
  });
});

describe('findMatch', () => {
  it('sadeleştirilmiş sorgunun asıl metindeki yerini bulur', () => {
    expect(findMatch('Final Sınav Programı', 'sinav')).toEqual([6, 11]);
    expect(findMatch('Kütüphane', 'xyz')).toBeNull();
    expect(findMatch('Kütüphane', '  ')).toBeNull();
  });
});
