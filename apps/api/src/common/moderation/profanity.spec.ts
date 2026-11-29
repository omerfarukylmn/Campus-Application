import { findProfanity } from './profanity.js';

describe('findProfanity (kelime listesi)', () => {
  it.each([
    ['Hoca orospu çocuğu', 'orospu'],
    ['ORUSPUUUU', 'ORUSPUUUU'],
    ['siktir git buradan', 'siktir'],
    ['SIKTIR', 'SIKTIR'],
    ['s1kt1r lan', 's1kt1r'],
    ['yemekler berbat amk', 'amk'],
    ['4mk ya', '4mk'],
    ['ne biçim iş a m k', 'a m k'],
    ['o.r.o.s.p.u', 'o.r.o.s.p.u'],
    ['bu ne aq', 'aq'],
    ['piçler', 'piçler'],
    ['yarrrrak gibi', 'yarrrrak'],
    ['anasınısikeyim', 'anasınısikeyim'],
    ['şerefsizler', 'şerefsizler'],
    ['gerizekalı mısın', 'gerizekalı'],
    ['what the fuck', 'fuck'],
  ])('engeller: %s', (text, word) => {
    expect(findProfanity(text)).toBe(word);
  });

  it.each([
    'Yemekler çok güzeldi, teşekkürler!',
    'sik sik gelirim buraya', // sık sık (Türkçe klavyesiz)
    'canım sıktı, ders çok sıkıcı',
    'canim sikti ders cok sikici',
    'kitapları eve götürdüm',
    'fahiş fiyat, 450 TL çok',
    'kayarak düştüm, sayarak geçtim, okuyarak öğrendim',
    'amin, amca, Amasya',
    'sikke koleksiyonu satıyorum',
    'cunta dönemi kitabı',
    'Masa 1.500 TL, A blok 2. kat',
    'Arduino atölyesi harikaydı',
    'İbn-i Sina anısına',
    'Aşık Veysel şiirleri — asiktir yazmışım',
  ])('masum metni geçirir: %s', (text) => {
    expect(findProfanity(text)).toBeNull();
  });
});
