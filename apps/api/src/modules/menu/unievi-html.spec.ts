import { dateOf, normalizeDishName, parseDailyMenu, parseMenus } from './unievi-html.js';

/** Üniversite Evi anasayfasının menü kutusuna benzeyen sayfa (Ekim 2026'daki görünüm) */
const page = (menu: string) => `<!doctype html><html><body>
<nav><a href="/tr/page/35865">Aylık Yemek Menüsü</a><a href="/tr">Ana Sayfa</a></nav>
<section class="food">
  <img src="/designV2/assets/front/img/university-food.jpg">
  <h3>G&uuml;n&uuml;n Men&uuml;s&uuml;</h3>
  ${menu}
</section>
<section class="links"><img src="home-shape2.svg"><a href="https://ebys.firat.edu.tr">https://ebys.firat.edu.tr</a><span>EBYS</span></section>
</body></html>`;

describe('Üniversite Evi günün menüsü', () => {
  it('tarih ve yemekleri okur; kısaltmayı açar, cümle düzenine çevirir', () => {
    const html = page(`<h4>16 Ekim 2026 Cuma</h4>
      <p>BİBER DOLMASI</p><p>M.ÇORBA</p><p>İRMİK HELVASI</p><p>YOĞURT</p>`);
    expect(parseDailyMenu(html)).toEqual({
      date: '2026-10-16',
      dishes: ['Biber dolması', 'Mercimek çorbası', 'İrmik helvası', 'Yoğurt'],
    });
  });

  it('liste, kalori ve tekrar eden satırlarda da çalışır', () => {
    const html = page(`<div class="date">19.10.2026</div><ul>
      <li>EZOGELİN ÇORBASI (180 kcal)</li><li>TAVUK SOTE 350 KCAL</li>
      <li>B.PİLAVI</li><li>tavuk sote</li><li>AYRAN</li></ul>`);
    expect(parseDailyMenu(html)).toEqual({
      date: '2026-10-19',
      dishes: ['Ezogelin çorbası', 'Tavuk sote', 'Bulgur pilavı', 'Ayran'],
    });
  });

  it('menü kutusu yoksa veya tarih okunamazsa null döner', () => {
    expect(parseDailyMenu('<html><body><h1>Bakımdayız</h1></body></html>')).toBeNull();
    expect(parseDailyMenu(page('<p>Menü yakında</p><p>BİBER DOLMASI</p>'))).toBeNull();
  });

  it('kutudan sonra gelen bağlantı ve yazılar yemek sanılmaz', () => {
    // section kapanmasa bile adres satırında durur
    const html = `<div><h3>Günün Menüsü</h3><h4>20 Ekim 2026 Salı</h4><p>KARNIYARIK</p>
      <img src="x.svg"><a href="https://ebys.firat.edu.tr">https://ebys.firat.edu.tr</a><p>EBYS</p></div>`;
    expect(parseDailyMenu(html)?.dishes).toEqual(['Karnıyarık']);
  });

  it('sitenin düzeni: menüden sonra yazısız görseller ve hizmet bağlantıları gelir', () => {
    // Ekim 2026'daki anasayfa: Üniversite Evi başlığı, görsel, Günün Menüsü kutusu, ardından
    // yazısız görseller ve EBYS (yalnız görsel), ABS, Takvim, OBS ... bağlantıları
    const html = `<nav><a href="/tr/page/35865">Aylık Yemek Menüsü</a></nav>
      <h2>Üniversite Evi</h2><img src="/university-food.jpg">
      <div class="menu"><h3>Günün Menüsü</h3><span>16 Ekim 2026 Cuma</span>
      <ul><li>BİBER DOLMASI</li><li>M.ÇORBA</li><li>İRMİK HELVASI</li><li>YOĞURT</li></ul></div>
      <div><img src="a.png"><img src="b.png"></div>
      <div class="links"><a href="https://ebys.firat.edu.tr"><img src="ebys.png"></a>
      <a href="https://abs.firat.edu.tr">ABS</a><a href="/takvim.pdf">Takvim</a><a>OBS</a>
      <a>Uzaktan Eğitim</a><a>E-posta</a></div><h2>Üniversiteden Haberler</h2>`;
    expect(parseDailyMenu(html)).toEqual({
      date: '2026-10-16',
      dishes: ['Biber dolması', 'Mercimek çorbası', 'İrmik helvası', 'Yoğurt'],
    });
  });

  it('başlık sayfada önce başka yerde geçse de menü kutusu bulunur', () => {
    // Ekim 2026: başlık düz yazı, tarih h4, yemekler ayrı paragraflar, ardından 3 süs görseli ve
    // görünür yazısı adres olan EBYS bağlantısı
    const html = `<head><title>Günün Menüsü | Üniversite Evi</title></head>
      <div class="box"><div class="title">Günün Menüsü</div><h4>16 Ekim 2026 Cuma</h4>
      <p>BİBER DOLMASI</p><p>M.ÇORBA</p><p>İRMİK HELVASI</p><p>YOĞURT</p></div>
      <img src="home-shape2.svg" alt=""><img src="home-shape2.svg" alt=""><img src="home-shape2.svg" alt="">
      <a href="https://ebys.firat.edu.tr">https://ebys.firat.edu.tr</a><span>EBYS</span>`;
    expect(parseDailyMenu(html)?.dishes).toEqual([
      'Biber dolması',
      'Mercimek çorbası',
      'İrmik helvası',
      'Yoğurt',
    ]);
  });

  it('başlık ayrı bölümde, yemekler sonraki bölümde olabilir', () => {
    const html = `<section><h2>Günün <span>Menüsü</span></h2></section>
      <section><h4>22 Ekim 2026 Perşembe</h4><p>ETLİ NOHUT</p><p>P.PİLAVI</p></section>
      <section><p>DUYURULAR</p></section>`;
    expect(parseDailyMenu(html)).toEqual({
      date: '2026-10-22',
      dishes: ['Etli nohut', 'Pirinç pilavı'],
    });
  });

  it('en fazla 6 yemek alınır', () => {
    const items = ['A1', 'B2', 'C3', 'D4', 'E5', 'F6', 'G7']
      .map((_, i) => `<p>YEMEK ${'ABCDEFG'[i]}</p>`)
      .join('');
    expect(parseDailyMenu(page(`<h4>21 Ekim 2026</h4>${items}`))?.dishes).toHaveLength(6);
  });

  it('tarih ve ad biçimleri', () => {
    expect(dateOf('1 Kasım 2026 Pazar')).toBe('2026-11-01');
    expect(dateOf('31 Şubat 2026')).toBeNull();
    expect(normalizeDishName('K. FASULYE')).toBe('Kuru fasulye');
    expect(normalizeDishName('İZMİR KÖFTE')).toBe('İzmir köfte');
    expect(normalizeDishName('SIRA')).toBe('Sıra');
  });
});

/** 20 Ekim 2026'dan beri: "Haftalık Menü", her gün h4 tarih + ayrı paragraflarda yemekler */
const WEEK = `<!doctype html><html><body>
<nav><a href="/tr/page/35865">Aylık Yemek Menüsü</a></nav>
<h3>Üniversite Evi</h3><img src="/designV2/assets/front/img/university-food.jpg">
<div class="menu"><div class="title">Haftalık Menü</div>
<div class="day"><h4>19 Ekim 2026, Pazartesi</h4>
<p>ETLİ TAZE FASULYE</p><p>PİRİNÇ PİLAVI</p><p>MERCİMEK ÇORBA</p><p>YOĞURT</p></div>
<div class="day today"><h4>20 Ekim 2026, Salı <span class="badge">Bugün</span></h4>
<p>ORMAN KEBAP</p><p>BULGUR PİLAVI</p><p>YAYLA ÇORBA</p><p>MEYVE</p></div>
<div class="day"><h4>21 Ekim 2026, Çarşamba</h4>
<p>ROSTO KÖFTE</p><p>MAKARNA</p><p>DOMATES ÇORBA</p><p>TATLI</p></div>
<div class="day"><h4>22 Ekim 2026, Perşembe</h4>
<p>FIRINDA TAVUK</p><p>BULGUR PİLAVI</p><p>MERCİMEK ÇORBA</p><p>YOĞURT</p></div>
<div class="day"><h4>23 Ekim 2026, Cuma</h4>
<p>ETLİ KURU FASULYE</p><p>PİRİNÇ PİLAVI</p><p>MEVSİM SALATA</p><p>T.HELVA</p></div></div>
<img src="home-shape2.svg" alt="">
<a href="https://ebys.firat.edu.tr">https://ebys.firat.edu.tr</a><span>EBYS</span>
<h2>Üniversiteden Haberler</h2></body></html>`;

describe('Üniversite Evi haftalık menüsü', () => {
  it('beş günü tarihleriyle okur; "Bugün" ve gün adları yemek sanılmaz', () => {
    const days = parseMenus(WEEK);
    expect(days.map((d) => d.date)).toEqual([
      '2026-10-19',
      '2026-10-20',
      '2026-10-21',
      '2026-10-22',
      '2026-10-23',
    ]);
    expect(days[1]).toEqual({
      date: '2026-10-20',
      dishes: ['Orman kebap', 'Bulgur pilavı', 'Yayla çorbası', 'Meyve'],
    });
    expect(days[4]?.dishes).toEqual([
      'Etli kuru fasulye',
      'Pirinç pilavı',
      'Mevsim salata',
      'Tahin helvası',
    ]);
  });

  it('"Bugün" ayrı satırda olsa da, gün adı tarihin altında yazsa da çalışır', () => {
    const html = `<p>Haftalık Menü</p><h4>21 Ekim 2026</h4><p>Çarşamba</p><p>Bugün</p>
      <p>ROSTO KÖFTE</p><p>MAKARNA</p><a href="https://abs.firat.edu.tr">ABS</a>`;
    expect(parseMenus(html)).toEqual([{ date: '2026-10-21', dishes: ['Rosto köfte', 'Makarna'] }]);
  });

  it('"... ÇORBA" katalog biçimine çevrilir', () => {
    expect(normalizeDishName('MERCİMEK ÇORBA')).toBe('Mercimek çorbası');
    expect(normalizeDishName('DOMATES ÇORBASI')).toBe('Domates çorbası');
    expect(normalizeDishName('ÇORBA')).toBe('Çorba');
  });
});
