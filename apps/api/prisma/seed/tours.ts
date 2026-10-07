import { foldSearchText } from '@kampus/shared';
import type { PrismaClient } from '../../src/generated/prisma/client.js';

interface SampleTour {
  title: string;
  summary: string;
  description: string;
  isFeatured?: boolean;
  isPublished: boolean;
  durationMinutes?: number;
  sortOrder: number;
  /** [nokta adı, bu durakta anlatılan] */
  stops: [string, string][];
}

const TOURS: SampleTour[] = [
  {
    title: 'İlk gün turu',
    summary: 'Yeni gelenler için olmazsa olmazlar',
    description:
      'Kayıt haftasında en çok sorulan yerler: öğrenci işleri, kütüphane, yemekhane, ring ve sağlık merkezi.',
    isFeatured: true,
    isPublished: true,
    sortOrder: 1,
    stops: [
      ['Rektörlük Binası', 'Kampüsün kalbi. Öğrenci İşleri zemin katta, sağ koridorda.'],
      ['Merkez Kütüphane', '7/24 çalışma salonu sınav döneminde açık. Kimlikle giriş.'],
      ['Merkez Yemekhane', 'Öğle 11:30–14:00. Bakiyeni OBS üzerinden yükleyebilirsin.'],
      ['Ziraat Bankası ATM', 'Burs ve KYK ödemeleri için en yakın ATM.'],
      ['Ring Durağı — Rektörlük', 'Ring 15 dakikada bir geçer; fakültelere buradan binilir.'],
      ['Mediko-Sosyal Merkezi', 'Muayene ücretsiz; randevuyu girişteki bankodan al.'],
    ],
  },
  {
    title: 'Tarihi Fırat',
    summary: '1975’ten bugüne kampüsün hikâyesi',
    description: 'Üniversitenin ilk binalarından bugüne uzanan, fotoğraf molalı bir yürüyüş.',
    isPublished: true,
    durationMinutes: 50,
    sortOrder: 2,
    stops: [
      ['Fırat Üniversitesi Müzesi', 'Kuruluş yıllarının fotoğrafları ve ilk diplomalar burada.'],
      ['Rektörlük Binası', 'Kampüsün ilk binalarından; cephesi 1980’lerden kalma.'],
      ['Mühendislik Fakültesi', 'Üniversitenin en eski fakültelerinden biri.'],
      ['Botanik Bahçesi', 'Eski tarla arazisi bugün yöreye özgü bitkilerle dolu bir bahçe.'],
      ['Kongre ve Kültür Merkezi', 'Mezuniyet törenlerinin yapıldığı salon.'],
    ],
  },
  {
    title: 'Yemek ve kafe rotası',
    summary: 'Uygun fiyatlı lezzet durakları',
    description: 'Ders arasında nereye gidilir? Kampüsün yeme-içme noktaları.',
    isPublished: true,
    sortOrder: 3,
    stops: [
      ['Merkez Yemekhane', 'Dört kap yemek öğrenciye 45,00 TL.'],
      ['Teknoloji Fak. Kafeterya', 'Tost ve çay; laboratuvar arası hızlı mola.'],
      ['Kampüs Kafe', 'Akşamları açık; grup çalışması için uygun.'],
    ],
  },
  {
    title: 'Spor tesisleri',
    summary: 'Salonlar, havuz ve saha',
    description: 'Hazırlık aşamasında.',
    isPublished: false,
    sortOrder: 4,
    stops: [['Kapalı Spor Salonu', 'Fitness salonu öğrenci kartıyla ücretsiz.']],
  },
];

/** tours örnek verisi — Sahibi: Üye 4. Tekrar çalıştırılabilir: aynı başlıklı tur tekrar eklenmez. */
export async function seedTours(prisma: PrismaClient): Promise<void> {
  const places = new Map(
    (
      await prisma.place.findMany({ where: { deletedAt: null }, select: { id: true, name: true } })
    ).map((p) => [p.name, p.id]),
  );
  for (const tour of TOURS) {
    const exists = await prisma.tour.findFirst({
      where: { title: tour.title, deletedAt: null },
      select: { id: true },
    });
    if (exists) continue;
    const stops = tour.stops.flatMap(([name, note]) => {
      const placeId = places.get(name);
      return placeId ? [{ placeId, note }] : [];
    });
    const { stops: _samples, ...fields } = tour;
    await prisma.tour.create({
      data: {
        ...fields,
        searchText: foldSearchText(`${tour.title} ${tour.summary} ${tour.description}`),
        stops: { create: stops.map((s, i) => ({ ...s, position: i + 1 })) },
      },
    });
  }
}
