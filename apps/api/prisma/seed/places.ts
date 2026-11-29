import { foldSearchText } from '@kampus/shared';
import type { PrismaClient } from '../../src/generated/prisma/client.js';
import type { PlaceCategory } from '../../src/generated/prisma/enums.js';

interface CampusPlace {
  name: string;
  category: PlaceCategory;
  lat: number;
  lng: number;
  locationHint?: string;
  openingHours?: string;
  phone?: string;
  description?: string;
}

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

const WEEKDAYS_9_5 = '08:00–17:00 · Hafta içi';

/**
 * Kampüs noktaları — konum, çalışma saati ve telefonlar Google Haritalar'daki kayıtlardan alındı
 * (Ekim 2026). Google'da olmayan bilgi (bina içi tarif, açıklama) uydurulmadı; panelden eklenir.
 * Fakülte adları üniversitenin bugünkü resmi adlarıdır (Google'da eski adlar görünebilir:
 * "İnsani ve Sosyal Bilimler" → İnsan ve Toplum Bilimleri, "Fen-Edebiyat" → Fen Fakültesi).
 * Duraklar: Elazığ Ulaşım (Elazığ Kart) verisi otomatik okumaya kapalı; Google'da kampüs içinde
 * kayıtlı tek durak var. Diğer duraklar panelden (Google'dan kopyalanan konumla) eklenir.
 */
export const CAMPUS_PLACES: CampusPlace[] = [
  // ------------------------------------------------------------- idari
  {
    name: 'Rektörlük',
    category: 'OTHER',
    lat: 38.6777569,
    lng: 39.2019556,
    openingHours: WEEKDAYS_9_5,
    phone: '(0424) 237 00 00',
  },
  {
    name: 'Öğrenci İşleri Daire Başkanlığı',
    category: 'OTHER',
    lat: 38.6737348,
    lng: 39.1884772,
    openingHours: '08:00–12:00, 13:00–17:00 · Hafta içi',
  },
  // ------------------------------------------------------------- fakülteler
  {
    name: 'Mühendislik Fakültesi',
    category: 'FACULTY',
    lat: 38.6742996,
    lng: 39.1888782,
    locationHint: 'Dekanlık binası',
    openingHours: WEEKDAYS_9_5,
  },
  { name: 'Bilgisayar Mühendisliği Bölümü', category: 'FACULTY', lat: 38.6727986, lng: 39.1890337 },
  {
    name: 'Elektrik-Elektronik Mühendisliği Bölümü',
    category: 'FACULTY',
    lat: 38.6747649,
    lng: 39.1866925,
  },
  { name: 'Mekatronik Mühendisliği Bölümü', category: 'FACULTY', lat: 38.6726096, lng: 39.1888808 },
  { name: 'Yazılım Mühendisliği Bölümü', category: 'FACULTY', lat: 38.6749863, lng: 39.1928281 },
  {
    name: 'Teknoloji Fakültesi',
    category: 'FACULTY',
    lat: 38.6812759,
    lng: 39.1960829,
    openingHours: '07:00–23:00 · Pazartesi–Cumartesi',
  },
  { name: 'Fen Fakültesi', category: 'FACULTY', lat: 38.681067, lng: 39.202835 },
  {
    name: 'İnsan ve Toplum Bilimleri Fakültesi',
    category: 'FACULTY',
    lat: 38.6810278,
    lng: 39.2033225,
    phone: '(0424) 218 78 15',
  },
  {
    name: 'İktisadi ve İdari Bilimler Fakültesi',
    category: 'FACULTY',
    lat: 38.6845931,
    lng: 39.1942496,
    phone: '(0424) 607 41 51',
  },
  { name: 'Eğitim Fakültesi', category: 'FACULTY', lat: 38.6806196, lng: 39.1946681 },
  { name: 'Mimarlık Fakültesi', category: 'FACULTY', lat: 38.673893, lng: 39.1920733 },
  { name: 'Spor Bilimleri Fakültesi', category: 'FACULTY', lat: 38.6823731, lng: 39.1939437 },
  { name: 'Sağlık Bilimleri Fakültesi', category: 'FACULTY', lat: 38.6837294, lng: 39.1941529 },
  { name: 'Su Ürünleri Fakültesi', category: 'FACULTY', lat: 38.6842232, lng: 39.1939863 },
  { name: 'Tıp Fakültesi', category: 'FACULTY', lat: 38.6790358, lng: 39.2046975 },
  {
    name: 'Diş Hekimliği Fakültesi',
    category: 'FACULTY',
    lat: 38.6798349,
    lng: 39.2044486,
    phone: '(0424) 237 89 85',
  },
  {
    name: 'Eczacılık Fakültesi',
    category: 'FACULTY',
    lat: 38.677929,
    lng: 39.1885568,
    openingHours: WEEKDAYS_9_5,
  },
  {
    name: 'Veteriner Fakültesi',
    category: 'FACULTY',
    lat: 38.6790546,
    lng: 39.2007919,
    phone: '(0424) 212 85 25',
  },
  { name: 'İlahiyat Fakültesi', category: 'FACULTY', lat: 38.6792922, lng: 39.188852 },
  { name: 'Devlet Konservatuvarı', category: 'FACULTY', lat: 38.6806276, lng: 39.2000147 },
  {
    name: 'İletişim Fakültesi',
    category: 'FACULTY',
    lat: 38.624641,
    lng: 39.0986574,
    locationHint: 'Ana kampüsün dışında, şehrin batısında',
  },
  // ------------------------------------------------------------- kütüphane, yemek
  {
    name: 'Merkez Kütüphanesi',
    category: 'LIBRARY',
    lat: 38.6801178,
    lng: 39.1960397,
    openingHours: '7/24 açık',
  },
  {
    name: 'Merkez Yemekhane',
    category: 'FOOD',
    lat: 38.6793283,
    lng: 39.1965592,
    openingHours: 'Öğle 11:00–13:00 (Pzt 13:30’a kadar) · Akşam 15:00–16:30 · Hafta içi',
    description: 'Google Haritalar’da “University House” adıyla kayıtlı.',
  },
  {
    name: '30. Yıl Cafe',
    category: 'FOOD',
    lat: 38.681688,
    lng: 39.1964151,
    openingHours: '08:00–22:30 · Hafta içi',
  },
  {
    name: 'Sosyal Tesis',
    category: 'FOOD',
    lat: 38.6795982,
    lng: 39.2011157,
    locationHint: 'Veteriner Fakültesi yanı',
    openingHours: '07:30–22:00 · Her gün',
  },
  // ------------------------------------------------------------- ulaşım
  { name: 'Otobüs Durağı', category: 'TRANSIT', lat: 38.675893, lng: 39.1927189 },
  // ------------------------------------------------------------- ATM
  {
    name: 'Ziraat Bankası ATM (Hastane)',
    category: 'ATM',
    lat: 38.6801606,
    lng: 39.2063888,
  },
  {
    name: 'Ziraat Bankası ATM (Üniversite İçi Yolu)',
    category: 'ATM',
    lat: 38.67456,
    lng: 39.18945,
    locationHint: 'Üniversite İçi Yolu No:68',
  },
  { name: 'VakıfBank ATM', category: 'ATM', lat: 38.67808, lng: 39.201675 },
  {
    name: 'Yapı Kredi ATM',
    category: 'ATM',
    lat: 38.6802479,
    lng: 39.2065687,
    locationHint: 'Tıp Fakültesi polikliniği',
  },
  {
    name: 'İş Bankası ATM',
    category: 'ATM',
    lat: 38.6788672,
    lng: 39.2011691,
    locationHint: 'Veteriner Fakültesi',
  },
  // ------------------------------------------------------------- sağlık, spor
  {
    name: 'Fırat Üniversitesi Hastanesi',
    category: 'HEALTH',
    lat: 38.6808449,
    lng: 39.2054952,
    openingHours: 'Poliklinik 09:00–12:00, 13:30–17:00 · Hafta içi',
    phone: '(0424) 233 35 55',
  },
  {
    name: 'Çok Amaçlı Spor Salonu',
    category: 'SPORTS',
    lat: 38.6828006,
    lng: 39.1940862,
    openingHours: '08:00–20:00 · Hafta içi',
  },
  // ------------------------------------------------------------- yurtlar (dorms seed'iyle aynı adlar)
  {
    name: 'Ahmet Kabaklı KYK Erkek Öğrenci Yurdu',
    category: 'DORM',
    lat: 38.6922451,
    lng: 39.1711625,
    locationHint: 'Çaydaçıra Mah., Anguzu Baba Sk. 50/1',
    phone: '(0424) 502 01 90',
  },
  {
    name: 'Fırat KYK Erkek Öğrenci Yurdu',
    category: 'DORM',
    lat: 38.672838,
    lng: 39.21233,
    locationHint: 'Nail Bey Mah., Çavuldur Sk. No:6',
    phone: '(0424) 234 07 52',
  },
  {
    name: 'Fethi Sekin KYK Kız Öğrenci Yurdu',
    category: 'DORM',
    lat: 38.6523986,
    lng: 39.1585783,
    locationHint: 'Ataşehir Mah., Kibar Sk. No:24',
  },
  {
    name: 'Harput KYK Kız Öğrenci Yurdu',
    category: 'DORM',
    lat: 38.6767107,
    lng: 39.1839681,
    locationHint: 'Üniversite Mah., Üniversite Sk.',
  },
  {
    name: 'İzzetpaşa KYK Kız Öğrenci Yurdu',
    category: 'DORM',
    lat: 38.6778923,
    lng: 39.1584983,
    locationHint: 'Şahinkaya Mah.',
  },
  {
    name: 'Ömer Bilginoğlu KYK Erkek Öğrenci Yurdu',
    category: 'DORM',
    lat: 38.6560859,
    lng: 39.1562635,
    locationHint: 'Ataşehir Mah.',
    phone: '(0424) 247 68 91',
  },
  {
    name: 'Sare Ana KYK Kız Öğrenci Yurdu',
    category: 'DORM',
    lat: 38.6747138,
    lng: 39.1846785,
    locationHint: 'Üniversite Mah.',
  },
  {
    name: 'Elazığ Özel Gül Yükseköğretim Kız Öğrenci Yurdu',
    category: 'DORM',
    lat: 38.6794368,
    lng: 39.2079261,
    locationHint: 'Üniversite Mah., Efe Sk. No:21',
    phone: '0530 697 29 39',
  },
  {
    name: 'Elazığ Özel Çayda Çıra Kız Öğrenci Yurdu',
    category: 'DORM',
    lat: 38.6795816,
    lng: 39.211502,
    locationHint: 'Üniversite Mah., Şht. Ütgm. M. Mustafa Güler Sk. No:69',
  },
  {
    name: 'Özel TAN Kız Öğrenci Yurdu',
    category: 'DORM',
    lat: 38.6713425,
    lng: 39.1820651,
    locationHint: 'Cumhuriyet Mah., 155. Sk. No:5',
    phone: '(0424) 247 52 79',
  },
  {
    name: 'Özel Çelikkol Kız Öğrenci Yurdu',
    category: 'DORM',
    lat: 38.675324,
    lng: 39.244788,
    locationHint: 'Kırklar Mah., Tomurcuk Sk. No:3',
    phone: '(0424) 247 19 18',
  },
  {
    name: 'Şah Cihan Sultan Yükseköğretim Kız Öğrenci Yurdu',
    category: 'DORM',
    lat: 38.6492716,
    lng: 39.1317125,
    locationHint: 'Hilalkent, 400. Sk. No:1',
    phone: '(0424) 247 84 77',
  },
  {
    name: 'Özel Safran Yükseköğrenim Erkek Öğrenci Yurdu',
    category: 'DORM',
    lat: 38.6857153,
    lng: 39.2065752,
    locationHint: 'Yeni Mah., İnci Sk. No:28',
    phone: '0533 406 40 46',
  },
  {
    name: 'Özel Marifet Elazığ Yükseköğretim Erkek Öğrenci Yurdu',
    category: 'DORM',
    lat: 38.6604167,
    lng: 39.1812305,
    locationHint: 'Ataşehir Mah., Çankaya Sk. No:6/1',
    phone: '0501 168 23 34',
  },
  {
    name: 'Bilgin Erkek Öğrenci Yurdu',
    category: 'DORM',
    lat: 38.674482,
    lng: 39.2259654,
    locationHint: 'İcadiye Mah., Hürriyet Cd. No:24',
    phone: '0530 314 40 84',
  },
  // ------------------------------------------------------------- salonlar
  {
    name: 'Atatürk Kültür Merkezi (AKM)',
    category: 'OTHER',
    lat: 38.6738857,
    lng: 39.1892665,
  },
  {
    name: 'Mustafa Temizer Konferans Salonu',
    category: 'OTHER',
    lat: 38.6790965,
    lng: 39.2002209,
  },
  {
    name: 'Bahaeddin Ögel Konferans Salonu',
    category: 'OTHER',
    lat: 38.6806692,
    lng: 39.2022339,
    openingHours: WEEKDAYS_9_5,
  },
];

/**
 * Artık kullanılmayan adlar: ilk sürümün yaklaşık konumlu örnek noktaları ve adı değişen yurtlar.
 * Veritabanında kaldıysa kaldırılır (yumuşak silme).
 */
const RETIRED_SAMPLE_NAMES = [
  'Rektörlük Binası',
  'Merkez Kütüphane',
  'Teknoloji Fak. Kafeterya',
  'Kampüs Kafe',
  'Ring Durağı — Rektörlük',
  'Ring Durağı — Tıp Fakültesi',
  'Otobüs Durağı — Ana Kapı',
  'Ziraat Bankası ATM',
  'Halkbank ATM',
  'Mediko-Sosyal Merkezi',
  'Kampüs Eczanesi',
  'Kapalı Spor Salonu',
  'Yarı Olimpik Yüzme Havuzu',
  'Hazar KYK Yurdu',
  'Fırat Kız Öğrenci Yurdu',
  'Kongre ve Kültür Merkezi',
  'Fırat Üniversitesi Müzesi',
  'Botanik Bahçesi',
  // Yurtlar adım 7'de dorms verisiyle aynı adlara geçti; eski adlar ve belirsiz kayıt kaldırılır
  'Fırat Üniversitesi YK Öğrenci Yurdu',
  'KYK Fırat Öğrenci Yurdu',
  'Fethi Sekin KYK Kız Yurdu',
];

/**
 * places verisi — Sahibi: Üye 4. Tekrar çalıştırılabilir: aynı adlı nokta varsa konumu ve bilgileri
 * güncellenir (panelde eklenen fotoğraflara ve başka noktalara dokunulmaz).
 */
export async function seedPlaces(prisma: PrismaClient): Promise<void> {
  await prisma.place.updateMany({
    where: { name: { in: RETIRED_SAMPLE_NAMES }, deletedAt: null },
    data: { deletedAt: new Date(), isActive: false },
  });
  for (const place of CAMPUS_PLACES) {
    const data = {
      category: place.category,
      lat: place.lat,
      lng: place.lng,
      locationHint: place.locationHint ?? null,
      openingHours: place.openingHours ?? null,
      phone: place.phone ?? null,
      description: place.description ?? '',
      searchText: foldSearchText(
        `${place.name} ${place.locationHint ?? ''} ${LABELS[place.category]} ${place.description ?? ''}`,
      ),
    };
    const existing = await prisma.place.findFirst({
      where: { name: place.name, deletedAt: null },
      select: { id: true },
    });
    if (existing) {
      await prisma.place.update({ where: { id: existing.id }, data });
    } else {
      await prisma.place.create({ data: { name: place.name, ...data } });
    }
  }
}
