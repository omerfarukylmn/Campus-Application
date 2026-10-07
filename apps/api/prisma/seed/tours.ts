import { foldSearchText } from '@kampus/shared';
import type { PrismaClient } from '../../src/generated/prisma/client.js';

interface CampusTour {
  title: string;
  summary: string;
  description: string;
  isFeatured?: boolean;
  isPublished: boolean;
  durationMinutes?: number;
  sortOrder: number;
  /** [nokta adı (places seed'deki ad), bu durakta anlatılan] */
  stops: [string, string][];
}

/**
 * Kampüs turları — durakların hepsi places seed'indeki gerçek noktalardır (Google Haritalar konumu).
 * Durak notlarında yalnızca o noktanın bilinen bilgisi (çalışma saati vb.) yazılır; rehber metni
 * panelden (Turlar) zenginleştirilir. Süre yazılmayan turda süre yürüme mesafesinden hesaplanır.
 */
const TOURS: CampusTour[] = [
  {
    title: 'İlk gün turu',
    summary: 'Yeni gelenlerin ilk hafta bulması gereken yerler',
    description:
      'Öğrenci İşleri’nden başlayıp durak, yemekhane, kütüphane ve rektörlüğün önünden geçerek hastanede biten kısa bir yürüyüş.',
    isFeatured: true,
    isPublished: true,
    sortOrder: 1,
    stops: [
      [
        'Öğrenci İşleri Daire Başkanlığı',
        'Kayıt, belge ve öğrenci kimliği işleri burada. Hafta içi 08:00–12:00 ve 13:00–17:00.',
      ],
      [
        'Otobüs Durağı',
        'Kampüsteki belediye otobüsü durağı. Hat ve saatler için anasayfadaki “Ulaşım” düğmesi Elazığ Ulaşım uygulamasını açar.',
      ],
      ['Merkez Yemekhane', 'Günün menüsü ve fiyatı uygulamadaki Yemekhane ekranında.'],
      ['Merkez Kütüphanesi', '7/24 açık çalışma alanı.'],
      ['Rektörlük', 'Üniversitenin yönetim binası. Hafta içi 08:00–17:00.'],
      ['Fırat Üniversitesi Hastanesi', 'Poliklinikler hafta içi 09:00–12:00 ve 13:30–17:00.'],
    ],
  },
  {
    title: 'Mühendislik kampüsü',
    summary: 'Mühendislik bölümleri, AKM ve Mimarlık',
    description:
      'Mühendislik Fakültesi dekanlığından başlayıp bölüm binalarını dolaşan, Mimarlık Fakültesi ve Yazılım Mühendisliği’nde biten tur.',
    isPublished: true,
    sortOrder: 2,
    stops: [
      ['Mühendislik Fakültesi', 'Dekanlık binası. Hafta içi 08:00–17:00.'],
      ['Elektrik-Elektronik Mühendisliği Bölümü', ''],
      ['Mekatronik Mühendisliği Bölümü', ''],
      ['Bilgisayar Mühendisliği Bölümü', ''],
      ['Atatürk Kültür Merkezi (AKM)', 'Konser, tiyatro ve konferansların yapıldığı salon.'],
      ['Mimarlık Fakültesi', ''],
      ['Yazılım Mühendisliği Bölümü', ''],
    ],
  },
  {
    title: 'Yemek ve kafe rotası',
    summary: 'Kampüste yeme-içme noktaları',
    description: 'Yemekhane, 30. Yıl Cafe ve Sosyal Tesis.',
    isPublished: true,
    sortOrder: 3,
    stops: [
      ['Merkez Yemekhane', 'Öğle 11:00–13:00 (pazartesi 13:30’a kadar), akşam 15:00–16:30.'],
      ['30. Yıl Cafe', 'Hafta içi 08:00–22:30.'],
      ['Sosyal Tesis', 'Veteriner Fakültesi’nin yanında; her gün 07:30–22:00.'],
    ],
  },
  {
    title: 'Konferans salonları',
    summary: 'Söyleşi ve etkinliklerin yapıldığı salonlar',
    description:
      'Kampüsteki konferans ve kültür salonları; etkinlik takvimi Etkinlikler sekmesinde.',
    isPublished: true,
    sortOrder: 4,
    stops: [
      ['Atatürk Kültür Merkezi (AKM)', ''],
      ['Mustafa Temizer Konferans Salonu', ''],
      ['Bahaeddin Ögel Konferans Salonu', 'Hafta içi 08:00–17:00.'],
    ],
  },
  {
    // Yayında değil: en az iki durak eklenince panelden yayımlanır
    title: 'Spor tesisleri',
    summary: 'Salonlar ve sahalar',
    description: 'Hazırlık aşamasında.',
    isPublished: false,
    sortOrder: 5,
    stops: [['Çok Amaçlı Spor Salonu', 'Hafta içi 08:00–20:00.']],
  },
];

/**
 * tours verisi — Sahibi: Üye 4. Tekrar çalıştırılabilir: aynı başlıklı tur varsa bilgileri ve
 * durakları bu listeyle değiştirilir.
 */
export async function seedTours(prisma: PrismaClient): Promise<void> {
  // İlk sürümün örnek turu (müze, botanik bahçesi gibi doğrulanmamış duraklarla): kaldırılır
  await prisma.tour.updateMany({
    where: { title: 'Tarihi Fırat', deletedAt: null },
    data: { deletedAt: new Date(), isPublished: false },
  });
  const places = new Map(
    (
      await prisma.place.findMany({ where: { deletedAt: null }, select: { id: true, name: true } })
    ).map((p) => [p.name, p.id]),
  );
  for (const tour of TOURS) {
    const stops = tour.stops
      .flatMap(([name, note]) => {
        const placeId = places.get(name);
        return placeId ? [{ placeId, note }] : [];
      })
      .map((stop, i) => ({ ...stop, position: i + 1 }));
    const { stops: _stops, ...fields } = tour;
    const data = {
      ...fields,
      isFeatured: tour.isFeatured ?? false,
      durationMinutes: tour.durationMinutes ?? null,
      searchText: foldSearchText(`${tour.title} ${tour.summary} ${tour.description}`),
    };
    const existing = await prisma.tour.findFirst({
      where: { title: tour.title, deletedAt: null },
      select: { id: true },
    });
    if (existing) {
      await prisma.$transaction([
        prisma.tourStop.deleteMany({ where: { tourId: existing.id } }),
        prisma.tour.update({
          where: { id: existing.id },
          data: { ...data, stops: { create: stops } },
        }),
      ]);
    } else {
      await prisma.tour.create({ data: { ...data, stops: { create: stops } } });
    }
  }
}
