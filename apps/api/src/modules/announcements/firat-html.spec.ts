import { describe, expect, it } from 'vitest';
import {
  decodeEntities,
  htmlToText,
  inferDate,
  parseDepartmentDetail,
  parseDepartmentList,
  parseNumericDate,
  parseUniversityDetail,
  parseUniversityList,
} from './firat-html.js';

/** Örnekler sitelerin Ekim 2026'daki işaretlemesinden kısaltıldı (yapı aynen korundu) */
const NOW = new Date('2026-10-07T12:00:00Z');

const DEPARTMENT_LIST = `
<div class=" news-section firat-container mt-5">
  <div class="news-section-card mb-3">
    <a href="https://bilgisayarmf.firat.edu.tr/announcements-detail/53881" style="display: flex;text-decoration: none;
    color: var(--text-color);">
      <div class="news-section-card-left "><img src="/images/base_images/firat_logo.png" alt=""></div>
      <div class="news-section-card-right ">
        <div class="new-section-card-right-top">
          <div class="news-section-card-right-title"><p>Bilgisayar Mühendisliği Üzerine Söyleşi Hk.</p></div>
          <div class="news-section-card-right-explanation">
            <p>
              Fırat &Uuml;niversitesi Bilgisayar M&uuml;hendisliği B&ouml;l&uuml;m&uuml; &quot;online&quot; s&ouml;yleşi...
            </p>
          </div>
        </div>
        <div class="news-bottom-row"><div class="news-section-card-left-date"><p>
          Cum
          Eki
           2
        </p></div></div>
      </div>
    </a>
    <a href="https://bilgisayarmf.firat.edu.tr/announcements-detail/53500" style="display: flex;">
      <div class="news-section-card-right ">
        <div class="news-section-card-right-title"><p>Yaz Okulu Hk.</p></div>
        <div class="news-section-card-right-explanation"><p>Yaz okulu ders listesi.</p></div>
        <div class="news-section-card-left-date"><p> Paz Ara 28 </p></div>
      </div>
    </a>
  </div>
  <div class="pagination"><a href="https://bilgisayarmf.firat.edu.tr/announcements-all/2">Sonraki</a></div>
  <div class="other-news col-lg-4">
    <div class="other-news-title mb-3"><p>Son Duyurular</p></div>
    <a href="https://bilgisayarmf.firat.edu.tr/announcements-detail/53881">
      <div class="other-news-card-img"><img src="/images/base_images/firat_logo.png" alt=""></div>
      <div class="other-news-card-title"><p> Bilgisayar Mühendisliği Üzerine ... </p>
        <span>02.10.2026</span></div>
    </a>
  </div>
</div>`;

const DEPARTMENT_DETAIL = `
<div class="new-section-detail-date"><p>
     5
    .10
    .2026
</p></div>
<div class="new-section-detail-title"><h3>
    Haftalık Ders Programı (Güncelleme: 05.10.2026 )
</h3></div>
<div class="new-section-detail-explanation">
  <p>  <p><a href="https://yazilimtf.firat.edu.tr/subdomain_files/yazilimtf.firat.edu.tr/files/1994/Ders Programı I.pdf">Ders Programı (I. &Ouml;ğretim)</a></p>
  <p>Değişiklikler kırmızıyla g&ouml;sterilmiştir.<br>Bölüm Başkanlığı</p></p>
</div>
<div id="files">
  <a href="/subdomain_files/yazilimtf.firat.edu.tr/files/1994/ek.xlsx">Ek liste</a>
</div>
</div>
<div class="other-news col-lg-4"><div class="other-news-title mb-3"><p>Diğer Duyurular</p></div></div>`;

const UNIVERSITY_LIST = `
<div class="blog-listing">
  <div class="blog-item">
    <div class="item-thumbnail">
      <a href="https://www.firat.edu.tr/page/announcement/jean-monnet-burs-programi-7616">
        <img style="object-fit: contain;" src="https://www.firat.edu.tr/images/announcement/6ac5.jpg" alt="x">
      </a>
    </div>
    <div class="thumbnail-overflow">
      <div class="comment-block"><a> Çar</a></div>
      <div class="date-block"><div
          class="month">Eki</div>
        <div class="day">07</div></div>
    </div>
    <h3 class="title"><a href="https://www.firat.edu.tr/page/announcement/jean-monnet-burs-programi-7616"
        class="main-color-1-hover">Jean Monnet Burs Programı 2027-2028  Başvuruları Başladı</a>
    </h3>
    <div class="item-excerpt blog-item-excerpt">
      <p> Başvurular&nbsp;27 Ağustos 2026&nbsp;tarihinde başlamış olup,&nbsp;27 Ekim 2026&nbsp;tarihinde sona erecektir.... </p>
    </div>
  </div>
  <div class="blog-item">
    <div class="item-thumbnail">
      <a href="/page/announcement/yks-ek-yerlestirme-7607">
        <img src="https://www.firat.edu.tr/front/images/about/index1/13.jpg" alt="">
      </a>
    </div>
    <div class="date-block"><div class="month">Eyl</div><div class="day">28</div></div>
    <h3 class="title"><a href="/page/announcement/yks-ek-yerlestirme-7607">2026 YKS EK YERLEŞTİRME</a></h3>
    <div class="item-excerpt"><p> için TIKLAYINIZ </p></div>
  </div>
</div>`;

const UNIVERSITY_DETAIL = `
<div class="entry-wrapper">
  <div class="post-content" style="display: none;">
      <h2 class="title">2026 YKS EK YERLEŞTİRME KAYIT DUYURUSU</h2>
      <p><span><strong>&nbsp;i&ccedil;in <a href="https://ogrencidb.firat.edu.tr/files/1889/YKS%20EK.pdf" target="_blank">TIKLAYINIZ</a></strong></span></p>
  </div>
  <div class="content-pad"><div class="item-content"><div class="item-meta blog-item-meta">
    <span>Güncellendiği Tarih: 28-09-2026 19:15 <span class="sep">|</span> </span>
  </div></div></div>
</div>`;

describe('metin ve tarih yardımcıları', () => {
  it('HTML karakterlerini Türkçe harflere çevirir', () => {
    expect(decodeEntities('&Uuml;niversite &ccedil;ay &#x15F;&#305;k &rsquo; &nbsp;')).toBe(
      'Üniversite çay şık ’  ',
    );
  });

  it('paragrafları boş satırla, satır sonlarını tek satırla ayırır', () => {
    expect(htmlToText('<p>Bir<br>iki</p><p>  Üç  </p><ul><li>a</li></ul>')).toBe(
      'Bir\niki\n\nÜç\n\n• a',
    );
  });

  it('noktalı ve tireli tarihleri İstanbul öğlesine çevirir', () => {
    expect(parseNumericDate(' 5 .10 .2026 ')?.toISOString()).toBe('2026-10-05T09:00:00.000Z');
    expect(parseNumericDate('28-09-2026 19:15')?.toISOString()).toBe('2026-09-28T09:00:00.000Z');
    expect(parseNumericDate('31.02.2026')).toBeNull();
  });

  it('yılı yazmayan tarih ileri düşerse geçen yıla alınır', () => {
    expect(inferDate(10, 2, NOW)?.toISOString()).toBe('2026-10-02T09:00:00.000Z');
    expect(inferDate(12, 28, NOW)?.toISOString()).toBe('2025-12-28T09:00:00.000Z');
  });
});

describe('bölüm sitesi', () => {
  it('listeyi okur; yan sütunda tam tarih varsa onu kullanır', () => {
    const items = parseDepartmentList(DEPARTMENT_LIST, 'https://bilgisayarmf.firat.edu.tr', NOW);
    expect(items).toHaveLength(2);
    expect(items[0]).toEqual({
      sourceId: 53881,
      url: 'https://bilgisayarmf.firat.edu.tr/announcements-detail/53881',
      title: 'Bilgisayar Mühendisliği Üzerine Söyleşi Hk.',
      summary: 'Fırat Üniversitesi Bilgisayar Mühendisliği Bölümü "online" söyleşi…',
      publishedAt: new Date('2026-10-02T09:00:00.000Z'),
      imageUrl: null,
    });
    // "Paz Ara 28": yan sütunda yok, yıl tahmin edilir
    expect(items[1]?.publishedAt.toISOString()).toBe('2025-12-28T09:00:00.000Z');
  });

  it('ayrıntıdan tarih, başlık, metin ve ekleri okur', () => {
    const detail = parseDepartmentDetail(
      DEPARTMENT_DETAIL,
      'https://yazilimtf.firat.edu.tr/announcements-detail/53900',
    );
    expect(detail.title).toBe('Haftalık Ders Programı (Güncelleme: 05.10.2026 )');
    expect(detail.publishedAt?.toISOString()).toBe('2026-10-05T09:00:00.000Z');
    expect(detail.body).toBe(
      'Ders Programı (I. Öğretim)\n\nDeğişiklikler kırmızıyla gösterilmiştir.\nBölüm Başkanlığı',
    );
    expect(detail.attachments).toEqual([
      {
        name: 'Ders Programı (I. Öğretim)',
        url: 'https://yazilimtf.firat.edu.tr/subdomain_files/yazilimtf.firat.edu.tr/files/1994/Ders%20Program%C4%B1%20I.pdf',
      },
      {
        name: 'Ek liste',
        url: 'https://yazilimtf.firat.edu.tr/subdomain_files/yazilimtf.firat.edu.tr/files/1994/ek.xlsx',
      },
    ]);
  });

  it('tanımadığı sayfada boş liste döner, hata fırlatmaz', () => {
    expect(
      parseDepartmentList('<html><body>Bakımda</body></html>', 'https://x.firat.edu.tr'),
    ).toEqual([]);
    expect(parseDepartmentDetail('<html></html>', 'https://x.firat.edu.tr/a').body).toBe('');
  });
});

describe('ana site (www.firat.edu.tr)', () => {
  it('listeyi okur; göreli adresleri tamamlar, süs görsellerini almaz', () => {
    const items = parseUniversityList(
      UNIVERSITY_LIST,
      'https://www.firat.edu.tr/tr/page/announcement',
      NOW,
    );
    expect(items.map((i) => [i.sourceId, i.publishedAt.toISOString(), i.imageUrl])).toEqual([
      [7616, '2026-10-07T09:00:00.000Z', 'https://www.firat.edu.tr/images/announcement/6ac5.jpg'],
      [7607, '2026-09-28T09:00:00.000Z', null],
    ]);
    expect(items[0]?.title).toBe('Jean Monnet Burs Programı 2027-2028 Başvuruları Başladı');
    expect(items[0]?.summary).toBe(
      'Başvurular 27 Ağustos 2026 tarihinde başlamış olup, 27 Ekim 2026 tarihinde sona erecektir…',
    );
    expect(items[1]?.url).toBe(
      'https://www.firat.edu.tr/page/announcement/yks-ek-yerlestirme-7607',
    );
  });

  it('ayrıntıdan metni ve bağlantıları okur', () => {
    const detail = parseUniversityDetail(
      UNIVERSITY_DETAIL,
      'https://www.firat.edu.tr/page/announcement/yks-ek-yerlestirme-7607',
    );
    expect(detail.title).toBe('2026 YKS EK YERLEŞTİRME KAYIT DUYURUSU');
    expect(detail.publishedAt?.toISOString()).toBe('2026-09-28T09:00:00.000Z');
    expect(detail.body).toBe('için TIKLAYINIZ');
    expect(detail.attachments).toEqual([
      { name: 'TIKLAYINIZ', url: 'https://ogrencidb.firat.edu.tr/files/1889/YKS%20EK.pdf' },
    ]);
  });
});
