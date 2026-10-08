import { foldSearchText } from '@kampus/shared';
import type { PrismaClient } from '../../src/generated/prisma/client.js';
import type { DormGender, DormType } from '../../src/generated/prisma/enums.js';

interface SeedDorm {
  /** places seed'indeki haritadaki noktayla aynı ad (yurt o noktaya bağlanır) */
  name: string;
  type: DormType;
  gender: DormGender;
  lat: number;
  lng: number;
  address: string;
  phone?: string;
  capacity?: number;
  description?: string;
}

const KYK_DESCRIPTION =
  'Gençlik ve Spor Bakanlığına bağlı devlet yurdu. Başvuru ve yerleştirme e-Devlet üzerinden yapılır; ' +
  'aylık ücret oda tipine (Tip 1–6) göre değişir.';
const PRIVATE_DESCRIPTION =
  'Özel öğrenci yurdu. Güncel fiyat, oda tipleri ve boş yer için yurdu arayın.';

/**
 * Elazığ'daki yurtlar — ad, konum, adres ve telefonlar Google Haritalar'daki kayıtlardan alındı
 * (Ekim 2026); KYK yurtlarının listesi kampusum.com ile karşılaştırıldı. Kapasiteler yurt tanıtım
 * sayfalarından (panelden düzeltilebilir). Özel yurtların fiyatları açık kaynakta yok: uydurulmadı, yurt yetkilisi
 * uygulamadan gönderir (onaydan geçer) ya da yönetici panelden girer. Türü belirsiz kayıtlar
 * (ör. Google'da "kız yurdu" görünen ortaokul pansiyonu) alınmadı. Fotoğraf eklenmedi.
 */
export const ELAZIG_DORMS: SeedDorm[] = [
  // ------------------------------------------------------------- KYK
  {
    name: 'Ahmet Kabaklı KYK Erkek Öğrenci Yurdu',
    type: 'KYK',
    gender: 'MALE',
    lat: 38.6922451,
    lng: 39.1711625,
    address: 'Çaydaçıra Mah., Anguzu Baba Sk. 50/1, Merkez/Elazığ',
    phone: '(0424) 502 01 90',
    capacity: 2500,
  },
  {
    name: 'Fırat KYK Erkek Öğrenci Yurdu',
    type: 'KYK',
    gender: 'MALE',
    lat: 38.672838,
    lng: 39.21233,
    address: 'Nail Bey Mah., Çavuldur Sk. No:6, Merkez/Elazığ',
    phone: '(0424) 234 07 52',
    description:
      `${KYK_DESCRIPTION}\n\nEk binalar: B Blok — Kültür Mah., Ferah Sk. No:7, (0424) 218 84 55 · ` +
      'Mehmet Gülaçtı Bloğu — Yeni Mah., Beyazıt Sk. No:1, (0424) 234 07 51.',
  },
  {
    name: 'Fethi Sekin KYK Kız Öğrenci Yurdu',
    type: 'KYK',
    gender: 'FEMALE',
    lat: 38.6523986,
    lng: 39.1585783,
    address: 'Ataşehir Mah., Kibar Sk. No:24, Merkez/Elazığ',
    capacity: 1750,
  },
  {
    name: 'Harput KYK Kız Öğrenci Yurdu',
    type: 'KYK',
    gender: 'FEMALE',
    lat: 38.6767107,
    lng: 39.1839681,
    address: 'Üniversite Mah., Üniversite Sk., Merkez/Elazığ',
  },
  {
    name: 'İzzetpaşa KYK Kız Öğrenci Yurdu',
    type: 'KYK',
    gender: 'FEMALE',
    lat: 38.6778923,
    lng: 39.1584983,
    address: 'Şahinkaya Mah., Merkez/Elazığ',
  },
  {
    name: 'Ömer Bilginoğlu KYK Erkek Öğrenci Yurdu',
    type: 'KYK',
    gender: 'MALE',
    lat: 38.6560859,
    lng: 39.1562635,
    address: 'Ataşehir Mah., Merkez/Elazığ',
    phone: '(0424) 247 68 91',
  },
  {
    name: 'Sare Ana KYK Kız Öğrenci Yurdu',
    type: 'KYK',
    gender: 'FEMALE',
    lat: 38.6747138,
    lng: 39.1846785,
    address: 'Üniversite Mah., Merkez/Elazığ',
    capacity: 1210,
  },
  // ------------------------------------------------------------- özel
  {
    name: 'Elazığ Özel Gül Yükseköğretim Kız Öğrenci Yurdu',
    type: 'PRIVATE',
    gender: 'FEMALE',
    lat: 38.6794368,
    lng: 39.2079261,
    address: 'Üniversite Mah., Efe Sk. No:21, Merkez/Elazığ',
    phone: '0530 697 29 39',
  },
  {
    name: 'Elazığ Özel Çayda Çıra Kız Öğrenci Yurdu',
    type: 'PRIVATE',
    gender: 'FEMALE',
    lat: 38.6795816,
    lng: 39.211502,
    address: 'Üniversite Mah., Şht. Ütgm. M. Mustafa Güler Sk. No:69, Merkez/Elazığ',
  },
  {
    name: 'Özel TAN Kız Öğrenci Yurdu',
    type: 'PRIVATE',
    gender: 'FEMALE',
    lat: 38.6713425,
    lng: 39.1820651,
    address: 'Cumhuriyet Mah., 155. Sk. No:5, Merkez/Elazığ',
    phone: '(0424) 247 52 79',
  },
  {
    name: 'Özel Çelikkol Kız Öğrenci Yurdu',
    type: 'PRIVATE',
    gender: 'FEMALE',
    lat: 38.675324,
    lng: 39.244788,
    address: 'Kırklar Mah., Tomurcuk Sk. No:3, Merkez/Elazığ',
    phone: '(0424) 247 19 18',
  },
  {
    name: 'Şah Cihan Sultan Yükseköğretim Kız Öğrenci Yurdu',
    type: 'PRIVATE',
    gender: 'FEMALE',
    lat: 38.6492716,
    lng: 39.1317125,
    address: 'Hilalkent, 400. Sk. No:1, Merkez/Elazığ',
    phone: '(0424) 247 84 77',
  },
  {
    name: 'Özel Safran Yükseköğrenim Erkek Öğrenci Yurdu',
    type: 'PRIVATE',
    gender: 'MALE',
    lat: 38.6857153,
    lng: 39.2065752,
    address: 'Yeni Mah., İnci Sk. No:28, Merkez/Elazığ',
    phone: '0533 406 40 46',
  },
  {
    name: 'Özel Marifet Elazığ Yükseköğretim Erkek Öğrenci Yurdu',
    type: 'PRIVATE',
    gender: 'MALE',
    lat: 38.6604167,
    lng: 39.1812305,
    address: 'Ataşehir Mah., Çankaya Sk. No:6/1, Merkez/Elazığ',
    phone: '0501 168 23 34',
  },
  {
    name: 'Bilgin Erkek Öğrenci Yurdu',
    type: 'PRIVATE',
    gender: 'MALE',
    lat: 38.674482,
    lng: 39.2259654,
    address: 'İcadiye Mah., Hürriyet Cd. No:24, Merkez/Elazığ',
    phone: '0530 314 40 84',
  },
];

/**
 * 2026-2027 KYK tarifesi. GSB aylık ücreti 1.590 TL olarak duyurdu; tiplere göre ayrıntılı liste
 * resmî olarak yayımlanmadı. Tip 1–6 rakamları basında yer alan tarifedir (Yeni Birlik, 8 Eylül
 * 2026). Resmî liste gelince yönetici panelden (Yurtlar → KYK tarifesi) günceller ve "resmî" işaretler.
 */
export const KYK_TARIFF_2026 = {
  period: '2026-2027',
  source: 'Basında yer alan tarife (Eylül 2026)',
  isOfficial: false,
  note:
    'GSB 2026-2027 için aylık ücreti 1.590 TL olarak duyurdu; oda tiplerine göre ayrıntılı liste ' +
    'resmî olarak yayımlanmadı. Tip 1 için bazı kaynaklarda 960 TL yazıyor. Kesin ücret yurt ' +
    "yerleştirmesinde e-Devlet'te görünür.",
  tiers: [
    { tier: 1, priceKurus: 100_000 },
    { tier: 2, priceKurus: 112_500 },
    { tier: 3, priceKurus: 112_500 },
    { tier: 4, priceKurus: 132_000 },
    { tier: 5, priceKurus: 145_500 },
    { tier: 6, priceKurus: 159_000 },
  ],
};

/**
 * dorms verisi — Sahibi: Üye 6. Tekrar çalıştırılabilir: yurt yoksa eklenir; varsa yalnızca
 * haritadaki noktaya bağlantısı tazelenir (panelde ve yetkilinin güncellemesiyle değişen bilgilere
 * dokunulmaz). Tarife yalnızca hiç girilmemişse yazılır.
 */
export async function seedDorms(prisma: PrismaClient): Promise<void> {
  await prisma.kykTariff.upsert({
    where: { id: 1 },
    create: { id: 1, ...KYK_TARIFF_2026 },
    update: {},
  });
  for (const dorm of ELAZIG_DORMS) {
    const place = await prisma.place.findFirst({
      where: { name: dorm.name, deletedAt: null },
      select: { id: true },
    });
    const linked = place
      ? await prisma.dorm.findFirst({ where: { placeId: place.id }, select: { name: true } })
      : null;
    const placeId = place && (!linked || linked.name === dorm.name) ? place.id : null;
    const existing = await prisma.dorm.findUnique({ where: { name: dorm.name } });
    if (existing) {
      if (!existing.placeId && placeId) {
        await prisma.dorm.update({ where: { id: existing.id }, data: { placeId } });
      }
      continue;
    }
    await prisma.dorm.create({
      data: {
        name: dorm.name,
        type: dorm.type,
        gender: dorm.gender,
        lat: dorm.lat,
        lng: dorm.lng,
        address: dorm.address,
        phone: dorm.phone ?? null,
        capacity: dorm.capacity ?? null,
        description:
          dorm.description ?? (dorm.type === 'KYK' ? KYK_DESCRIPTION : PRIVATE_DESCRIPTION),
        placeId,
        searchText: foldSearchText(`${dorm.name} ${dorm.address}`),
      },
    });
  }
}
