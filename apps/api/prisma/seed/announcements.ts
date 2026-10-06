import { foldSearchText } from '@kampus/shared';
import type { PrismaClient } from '../../src/generated/prisma/client.js';
import type { AnnouncementCategory } from '../../src/generated/prisma/enums.js';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

interface SampleAnnouncement {
  title: string;
  unit: string;
  category: AnnouncementCategory;
  body: string;
  /** Şu andan kaç ms önce yayımlandı (eksi: gelecekte, zamanlanmış) */
  ago: number | null;
  isPinned?: boolean;
  keyDates?: { label: string; value: string }[];
}

/**
 * announcements örnek verisi — Sahibi: Üye 1. Tekrar çalıştırılabilir: tablo doluysa dokunmaz.
 * Metinler örnektir; tarihler çalıştırıldığı ana göre ayarlanır ("2 saat önce", "Dün" ... görünsün diye).
 */
const SAMPLES: SampleAnnouncement[] = [
  {
    title: 'Güz dönemi final sınav programı açıklandı',
    unit: 'Öğrenci İşleri',
    category: 'ACADEMIC',
    ago: 2 * HOUR,
    isPinned: true,
    body: [
      'Sevgili öğrencilerimiz,',
      '2026–2027 Güz dönemi final sınavları 5 Ocak 2027 – 16 Ocak 2027 tarihleri arasında yapılacaktır. Sınav salonları ve saatleri bölüm bazında ekteki programda yer almaktadır.',
      'Sınava girerken öğrenci kimlik kartınızı yanınızda bulundurmanız zorunludur. Mazeret sınavı başvuruları, sınav tarihinden itibaren 5 iş günü içinde Öğrenci Bilgi Sistemi üzerinden yapılmalıdır.',
    ].join('\n\n'),
    keyDates: [
      { label: 'Final sınavları', value: '5–16 Oca 2027' },
      { label: 'Not girişi son gün', value: '20 Oca 2027' },
      { label: 'Bütünleme sınavları', value: '26–30 Oca 2027' },
    ],
  },
  {
    title: 'Kayıt yenileme için son gün 27 Kasım',
    unit: 'Rektörlük',
    category: 'ACADEMIC',
    ago: 26 * HOUR,
    body: [
      'Ders kaydını henüz yenilemeyen öğrencilerimizin 27 Kasım saat 23.59’a kadar Öğrenci Bilgi Sistemi üzerinden kayıt yenilemesi gerekmektedir.',
      'Danışman onayı bekleyen derslerin onay süreci 28 Kasım’da sona erecektir.',
    ].join('\n\n'),
  },
  {
    title: 'Kampüs ringi sefer saatleri değişti',
    unit: 'Ulaşım Birimi',
    category: 'TRANSPORT',
    ago: 3 * DAY,
    body: [
      'Kampüs içi ring seferleri 25 Kasım itibarıyla hafta içi 07.30–22.00 saatleri arasında 15 dakikada bir yapılacaktır.',
      'Hafta sonu seferleri 09.00–20.00 saatleri arasında 30 dakikada bir devam edecektir.',
    ].join('\n\n'),
  },
  {
    title: 'Merkezi yemekhane cumartesi kapalı',
    unit: 'SKS Daire Başkanlığı',
    category: 'DINING',
    ago: 4 * DAY,
    body: 'Bakım çalışmaları nedeniyle merkezi yemekhanede cumartesi günü yemek hizmeti verilmeyecektir. Fakülte kantinleri açık olacaktır.',
  },
  {
    title: 'Kütüphane final haftasında 7/24 açık',
    unit: 'Kütüphane ve Dokümantasyon',
    category: 'CAMPUS',
    ago: 6 * DAY,
    body: [
      'Merkezi Kütüphane final haftası boyunca kesintisiz hizmet verecektir.',
      'Gece saatlerinde girişler öğrenci kimlik kartıyla yapılacaktır. Grup çalışma odaları için rezervasyon kütüphane bankosundan alınabilir.',
    ].join('\n\n'),
  },
  {
    title: 'Erasmus+ staj hareketliliği başvuruları başladı',
    unit: 'Dış İlişkiler Ofisi',
    category: 'CAREER',
    ago: 9 * DAY,
    body: [
      'Erasmus+ staj hareketliliği başvuruları 15 Aralık’a kadar açıktır.',
      'Başvuru için not ortalamasının en az 2,20 olması ve dil sınavına girilmesi gerekmektedir. Ayrıntılar ofisin internet sayfasındadır.',
    ].join('\n\n'),
    keyDates: [
      { label: 'Son başvuru', value: '15 Ara 2026' },
      { label: 'Dil sınavı', value: '22 Ara 2026' },
    ],
  },
  {
    title: 'Bahar dönemi kulüp tanıtım günleri',
    unit: 'SKS Daire Başkanlığı',
    category: 'CAMPUS',
    ago: -3 * DAY,
    body: 'Öğrenci toplulukları bahar döneminin ilk haftası Kültür Merkezi önünde stant açacaktır. (Örnek zamanlanmış duyuru.)',
  },
];

export async function seedAnnouncements(prisma: PrismaClient): Promise<void> {
  if ((await prisma.announcement.count()) > 0) return;

  const now = Date.now();
  await prisma.announcement.createMany({
    data: SAMPLES.map((sample) => ({
      title: sample.title,
      body: sample.body,
      category: sample.category,
      unit: sample.unit,
      isPinned: sample.isPinned ?? false,
      publishedAt: sample.ago === null ? null : new Date(now - sample.ago),
      keyDates: sample.keyDates ?? [],
      searchText: foldSearchText(`${sample.title} ${sample.unit} ${sample.body}`),
    })),
  });
}
