import { foldSearchText, LISTING_RULES } from '@kampus/shared';
import type { PrismaClient } from '../../src/generated/prisma/client.js';
import type {
  ContactMethod,
  ItemCondition,
  ListingKind,
  LostType,
  RoommateGender,
} from '../../src/generated/prisma/enums.js';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

interface SampleListing {
  /** Örnek öğrenci hesabı (users seed'i) */
  owner: string;
  kind: ListingKind;
  title: string;
  description: string;
  priceKurus?: number;
  condition?: ItemCondition;
  lostType?: LostType;
  roommateGender?: RoommateGender;
  location: string;
  contactMethod: ContactMethod;
  /** Şu andan kaç saat önce yayınlandı */
  hoursAgo: number;
}

/**
 * Geliştirme için örnek ilanlar: yalnızca users seed'indeki örnek öğrenci hesaplarından, fotoğrafsız.
 * Telefon numaraları 0555 000 00 xx biçiminde örnektir (gerçek kişilere ait değildir).
 */
const SAMPLES: SampleListing[] = [
  {
    owner: 'ayse.yilmaz',
    kind: 'ITEM',
    title: 'Çalışma masası ve sandalye',
    description:
      'Mezun olduğum için satıyorum. 120×60 cm masa, çekmeceli; sandalye ayarlanabilir. Ufak bir çizik dışında sorunsuz. Elden teslim.',
    priceKurus: 125_000,
    condition: 'GOOD',
    location: 'Üniversite Mah.',
    contactMethod: 'WHATSAPP',
    hoursAgo: 5,
  },
  {
    owner: 'mert.kaya',
    kind: 'ITEM',
    title: 'Kalkülüs 1 ders kitabı (Thomas)',
    description: 'Türkçe baskı, içinde not yok. Mühendislik Fakültesi önünde teslim edebilirim.',
    priceKurus: 35_000,
    condition: 'LIKE_NEW',
    location: 'Mühendislik Fakültesi',
    contactMethod: 'PHONE',
    hoursAgo: 26,
  },
  {
    owner: 'zeynep.demir',
    kind: 'ITEM',
    title: 'Mini buzdolabı',
    description: 'Yurt odası için ideal, 1 yıl kullanıldı. Taşıması kolay.',
    priceKurus: 280_000,
    condition: 'GOOD',
    location: 'Çaydaçıra',
    contactMethod: 'EMAIL',
    hoursAgo: 50,
  },
  {
    owner: 'mert.kaya',
    kind: 'ITEM',
    title: 'Ücretsiz: ders notları ve fotokopiler',
    description: 'Fizik 1 ve Lineer Cebir notları. Alan olursa sevinirim.',
    priceKurus: 0,
    condition: 'FAIR',
    location: 'Merkezi Kütüphane',
    contactMethod: 'WHATSAPP',
    hoursAgo: 70,
  },
  {
    owner: 'zeynep.demir',
    kind: 'ROOMMATE',
    title: '2+1 eve kız ev arkadaşı',
    description:
      'Ataşehir’de eşyalı 2+1 evde bir oda boş. Faturalar ortak bölünüyor; kampüse otobüsle 15 dakika.',
    priceKurus: 400_000,
    roommateGender: 'FEMALE',
    location: 'Ataşehir',
    contactMethod: 'WHATSAPP',
    hoursAgo: 8,
  },
  {
    owner: 'mert.kaya',
    kind: 'ROOMMATE',
    title: 'Kampüse yürüme mesafesinde oda',
    description:
      '3+1 evde bir oda boşalıyor. Sessiz, ders çalışmaya uygun bir ev arkadaşı arıyoruz.',
    priceKurus: 325_000,
    roommateGender: 'MALE',
    location: 'Üniversite Mah.',
    contactMethod: 'PHONE',
    hoursAgo: 30,
  },
  {
    owner: 'ayse.yilmaz',
    kind: 'LOST',
    title: 'Siyah sırt çantası bulundu',
    description:
      'Kütüphane 2. katta masada kalmıştı. İçindekileri tarif eden sahibine teslim ederim.',
    lostType: 'FOUND',
    location: 'Merkezi Kütüphane',
    contactMethod: 'EMAIL',
    hoursAgo: 3,
  },
  {
    owner: 'zeynep.demir',
    kind: 'LOST',
    title: 'Öğrenci kimlik kartı kayıp',
    description:
      'Öğle yemeğinden sonra yemekhane çevresinde düşürmüş olabilirim. Bulan olursa yazsın.',
    lostType: 'LOST',
    location: 'Merkez Yemekhane',
    contactMethod: 'WHATSAPP',
    hoursAgo: 20,
  },
];

const SAMPLE_PHONES: Record<string, string> = {
  'ayse.yilmaz': '05550000001',
  'mert.kaya': '05550000002',
  'zeynep.demir': '05550000003',
};

/** listings örnek verisi — Sahibi: Üye 7. Tekrar çalıştırılabilir: aynı başlıklı ilan varsa dokunmaz. */
export async function seedListings(prisma: PrismaClient): Promise<void> {
  const now = Date.now();
  for (const sample of SAMPLES) {
    const owner = await prisma.user.findUnique({
      where: { email: `${sample.owner}@firat.edu.tr` },
      select: { id: true },
    });
    if (!owner) continue;
    const exists = await prisma.listing.findFirst({
      where: { ownerId: owner.id, title: sample.title },
      select: { id: true },
    });
    if (exists) continue;
    const publishedAt = new Date(now - sample.hoursAgo * HOUR);
    await prisma.listing.create({
      data: {
        ownerId: owner.id,
        kind: sample.kind,
        title: sample.title,
        description: sample.description,
        priceKurus: sample.priceKurus ?? null,
        condition: sample.condition ?? null,
        lostType: sample.lostType ?? null,
        roommateGender: sample.roommateGender ?? null,
        location: sample.location,
        contactMethod: sample.contactMethod,
        contactPhone:
          sample.contactMethod === 'EMAIL' ? null : (SAMPLE_PHONES[sample.owner] ?? null),
        publishedAt,
        expiresAt: new Date(publishedAt.getTime() + LISTING_RULES.DURATION_DAYS * DAY),
        searchText: foldSearchText(`${sample.title} ${sample.location} ${sample.description}`),
      },
    });
  }
}
