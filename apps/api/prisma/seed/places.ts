import { foldSearchText } from '@kampus/shared';
import type { PrismaClient } from '../../src/generated/prisma/client.js';
import type { PlaceCategory } from '../../src/generated/prisma/enums.js';

interface SamplePlace {
  name: string;
  category: PlaceCategory;
  /** Kampüs merkezine göre kuzey (+) / güney (−) metre */
  north: number;
  /** Kampüs merkezine göre doğu (+) / batı (−) metre */
  east: number;
  locationHint?: string;
  openingHours?: string;
  phone?: string;
  description?: string;
}

/** Kampüs merkezi (yaklaşık). Noktalar örnek veridir; gerçek konumlar panelden düzeltilir. */
const CENTER = { lat: 38.6775, lng: 39.1975 };
const toLatLng = (north: number, east: number) => ({
  lat: Number((CENTER.lat + north / 111_320).toFixed(6)),
  lng: Number((CENTER.lng + east / (111_320 * Math.cos((CENTER.lat * Math.PI) / 180))).toFixed(6)),
});

const LABELS: Record<PlaceCategory, string> = {
  FACULTY: 'Fakülte',
  LIBRARY: 'Kütüphane',
  FOOD: 'Yemek',
  TRANSIT: 'Ulaşım',
  ATM: 'ATM',
  HEALTH: 'Sağlık',
  SPORTS: 'Spor',
  DORM: 'Yurt',
  OTHER: 'Diğer',
};

export const SAMPLE_PLACES: SamplePlace[] = [
  {
    name: 'Rektörlük Binası',
    category: 'OTHER',
    north: 40,
    east: -60,
    locationHint: 'Ana giriş kapısının karşısı',
    openingHours: '08:00–17:00 · Hafta içi',
    phone: '(0424) 237 00 00',
    description:
      'Öğrenci İşleri zemin katta, sağ koridorda. Belge işleri için önce e-Devlet’e bakın.',
  },
  {
    name: 'Mühendislik Fakültesi',
    category: 'FACULTY',
    north: 330,
    east: -420,
    locationHint: 'Amfi 1 ve 2 giriş katında',
    openingHours: '08:00–22:00 · Hafta içi',
  },
  {
    name: 'Teknoloji Fakültesi',
    category: 'FACULTY',
    north: 420,
    east: 140,
    locationHint: 'B Blok laboratuvarlar',
    openingHours: '08:00–22:00 · Hafta içi',
  },
  {
    name: 'Fen Fakültesi',
    category: 'FACULTY',
    north: 520,
    east: 360,
    openingHours: '08:00–20:00 · Hafta içi',
  },
  {
    name: 'Tıp Fakültesi',
    category: 'FACULTY',
    north: -120,
    east: 620,
    openingHours: '08:00–18:00 · Hafta içi',
  },
  {
    name: 'İktisadi ve İdari Bilimler Fakültesi',
    category: 'FACULTY',
    north: 230,
    east: -760,
    openingHours: '08:00–20:00 · Hafta içi',
  },
  {
    name: 'Merkez Kütüphane',
    category: 'LIBRARY',
    north: 150,
    east: 60,
    locationHint: 'Salon B ikinci katta',
    openingHours: '08:00–23:00 · Sınav döneminde 7/24',
    phone: '(0424) 237 00 00 · Dahili 1080',
    description:
      'Çalışma salonuna öğrenci kimliğiyle girilir. Grup çalışma odaları için rezervasyon gerekir.',
  },
  {
    name: 'Merkez Yemekhane',
    category: 'FOOD',
    north: -40,
    east: 120,
    locationHint: 'Kütüphanenin güneyi',
    openingHours: '11:30–14:00, 16:30–19:00 · Hafta içi',
    phone: '(0424) 237 00 00 · Dahili 4410',
    description: 'Öğle ve akşam yemeği. Bakiyeni OBS üzerinden yükleyebilirsin.',
  },
  {
    name: 'Teknoloji Fak. Kafeterya',
    category: 'FOOD',
    north: 380,
    east: 220,
    openingHours: '08:00–18:00',
  },
  {
    name: 'Kampüs Kafe',
    category: 'FOOD',
    north: -260,
    east: -360,
    openingHours: '08:00–22:00',
    description: 'Tost, çay ve kahve. Akşamları ders çalışan çok olur.',
  },
  {
    name: 'Ring Durağı — Rektörlük',
    category: 'TRANSIT',
    north: -30,
    east: -140,
    openingHours: 'Ring: 07:30–23:00, 15 dakikada bir',
  },
  {
    name: 'Ring Durağı — Tıp Fakültesi',
    category: 'TRANSIT',
    north: -200,
    east: 560,
  },
  {
    name: 'Otobüs Durağı — Ana Kapı',
    category: 'TRANSIT',
    north: -420,
    east: -80,
    description: 'Şehir merkezine giden belediye otobüsleri.',
  },
  {
    name: 'Ziraat Bankası ATM',
    category: 'ATM',
    north: -120,
    east: -10,
    locationHint: 'Yemekhane girişinin solu',
  },
  {
    name: 'Halkbank ATM',
    category: 'ATM',
    north: 360,
    east: 60,
    locationHint: 'Teknoloji Fak. önü',
  },
  {
    name: 'Mediko-Sosyal Merkezi',
    category: 'HEALTH',
    north: -330,
    east: 300,
    openingHours: '08:30–17:00 · Hafta içi',
    phone: '(0424) 237 00 00 · Dahili 2440',
    description: 'Öğrencilere ücretsiz muayene. Acil durumda 112’yi arayın.',
  },
  {
    name: 'Kampüs Eczanesi',
    category: 'HEALTH',
    north: -380,
    east: 200,
    openingHours: '09:00–19:00',
  },
  {
    name: 'Kapalı Spor Salonu',
    category: 'SPORTS',
    north: -520,
    east: -520,
    openingHours: '09:00–22:00',
    description: 'Basketbol, voleybol ve fitness salonu. Öğrenci kartıyla ücretsiz.',
  },
  {
    name: 'Yarı Olimpik Yüzme Havuzu',
    category: 'SPORTS',
    north: -600,
    east: -300,
    openingHours: '10:00–21:00',
  },
  {
    name: 'Hazar KYK Yurdu',
    category: 'DORM',
    north: -760,
    east: -820,
  },
  {
    name: 'Fırat Kız Öğrenci Yurdu',
    category: 'DORM',
    north: 640,
    east: 760,
  },
  {
    name: 'Kongre ve Kültür Merkezi',
    category: 'OTHER',
    north: -230,
    east: 420,
    description: 'Konserler, söyleşiler ve mezuniyet törenleri burada yapılır.',
  },
  {
    name: 'Fırat Üniversitesi Müzesi',
    category: 'OTHER',
    north: 80,
    east: -280,
    openingHours: '10:00–16:00 · Hafta içi',
    description: '1975’ten bugüne üniversitenin tarihi, eski fotoğraflar ve arşiv belgeleri.',
  },
  {
    name: 'Botanik Bahçesi',
    category: 'OTHER',
    north: 620,
    east: -200,
    description: 'Kampüsün en sakin köşesi; yöreye özgü bitkiler ve gölet.',
  },
];

/** places örnek verisi — Sahibi: Üye 4. Tekrar çalıştırılabilir: adı olan nokta tekrar eklenmez. */
export async function seedPlaces(prisma: PrismaClient): Promise<void> {
  for (const sample of SAMPLE_PLACES) {
    const exists = await prisma.place.findFirst({
      where: { name: sample.name, deletedAt: null },
      select: { id: true },
    });
    if (exists) continue;
    const { north, east, ...fields } = sample;
    await prisma.place.create({
      data: {
        ...fields,
        ...toLatLng(north, east),
        description: sample.description ?? '',
        searchText: foldSearchText(
          `${sample.name} ${sample.locationHint ?? ''} ${LABELS[sample.category]} ${sample.description ?? ''}`,
        ),
      },
    });
  }
}
