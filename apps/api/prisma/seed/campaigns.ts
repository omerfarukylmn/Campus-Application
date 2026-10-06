import { foldSearchText } from '@kampus/shared';
import type { PrismaClient } from '../../src/generated/prisma/client.js';
import type { ApprovalStatus, BusinessCategory } from '../../src/generated/prisma/enums.js';

const DAY = 24 * 60 * 60 * 1000;
const img = (id: string) => `https://images.unsplash.com/${id}?w=800&h=400&fit=crop&auto=format`;

interface SampleBusiness {
  name: string;
  category: BusinessCategory;
  description: string;
  address: string;
  lat: number;
  lng: number;
  phone?: string;
  openingHours?: string;
  owners?: string[];
}

interface SampleCampaign {
  business: string;
  title: string;
  discountLabel: string;
  description: string;
  conditions: string[];
  code?: string;
  cover?: string;
  /** Şu andan kaç gün önce başladı / kaç gün sonra bitiyor */
  startedDaysAgo: number;
  endsInDays: number;
  status?: ApprovalStatus;
  rejectReason?: string;
}

const BUSINESSES: SampleBusiness[] = [
  {
    name: 'Kahve Durağı',
    category: 'FOOD',
    description: 'Çarşının ortasında, ders çalışmaya uygun sessiz bir kahveci.',
    address: 'Çarşı, Elazığ',
    lat: 38.6743,
    lng: 39.2227,
    phone: '0424 000 00 01',
    openingHours: '09:00–23:00',
    owners: ['isletme@firat.edu.tr'],
  },
  {
    name: 'Fırat Kırtasiye',
    category: 'STATIONERY',
    description: 'Fotokopi, cilt, çıktı ve kırtasiye malzemeleri.',
    address: 'Kampüs girişi, Fırat Üniversitesi',
    lat: 38.6772,
    lng: 39.2009,
    openingHours: '08:00–20:00',
  },
  {
    name: 'FitLife Spor Salonu',
    category: 'SPORTS',
    description: 'Fitness, pilates ve grup dersleri.',
    address: 'Üniversite Mah., Elazığ',
    lat: 38.6718,
    lng: 39.2105,
    openingHours: '07:00–23:00',
  },
  {
    name: 'Park Elazığ Sinema',
    category: 'ENTERTAINMENT',
    description: 'Park Elazığ AVM içinde 6 salonlu sinema.',
    address: 'Park Elazığ AVM, Elazığ',
    lat: 38.6688,
    lng: 39.1951,
  },
  {
    name: 'Harput Pide',
    category: 'FOOD',
    description: 'Odun fırınında Elazığ usulü pide ve lahmacun.',
    address: 'Harput Mah., Elazığ',
    lat: 38.6761,
    lng: 39.2142,
    openingHours: '11:00–22:00',
  },
];

const STUDENT_ID = 'Geçerli öğrenci kimliği göstermek zorunludur.';

const CAMPAIGNS: SampleCampaign[] = [
  {
    business: 'Kahve Durağı',
    title: 'Tüm sıcak içeceklerde öğrenci indirimi',
    discountLabel: '%20',
    description: 'Kahve, çay ve sıcak çikolatada öğrencilere her gün geçerli indirim.',
    conditions: [
      STUDENT_ID,
      'Diğer kampanyalarla birleştirilemez.',
      'Kişi başı günde 1 kez kullanılabilir.',
    ],
    code: 'FIRAT20',
    cover: img('photo-1509042239860-f550ce710b93'),
    startedDaysAgo: 10,
    endsInDays: 85,
  },
  {
    business: 'Fırat Kırtasiye',
    title: 'Defter ve kalemlerde indirim',
    discountLabel: '%15',
    description: 'Dönem başı kırtasiye alışverişinde öğrencilere özel.',
    conditions: [STUDENT_ID],
    code: 'KIRTASIYE15',
    cover: img('photo-1456735190827-d1262f71b8a3'),
    startedDaysAgo: 5,
    endsInDays: 60,
  },
  {
    business: 'FitLife Spor Salonu',
    title: 'Aylık üyelikte öğrenciye özel',
    discountLabel: '%30',
    description: 'Tüm grup dersleri dahil aylık üyelik öğrencilere indirimli.',
    conditions: [STUDENT_ID, 'İlk üyelikte geçerlidir.'],
    cover: img('photo-1534438327276-14e5300c3a48'),
    startedDaysAgo: 3,
    endsInDays: 95,
  },
  {
    business: 'Park Elazığ Sinema',
    title: 'Salı günleri 1 alana 1 bedava',
    discountLabel: '2 bilet',
    description: 'Salı günleri tüm seanslarda bir bilet alana ikincisi bedava.',
    conditions: [STUDENT_ID, 'Yalnızca salı günleri geçerlidir.'],
    code: 'SALI2',
    cover: img('photo-1489599849927-2ee91cede3ba'),
    startedDaysAgo: 20,
    endsInDays: 2,
  },
  {
    business: 'Harput Pide',
    title: 'Öğrenci menüsü: pide + ayran',
    discountLabel: '45 TL',
    description: 'Kıymalı veya kaşarlı pide ve ayran öğrencilere sabit fiyatla.',
    conditions: [STUDENT_ID, 'Paket servis siparişlerinde geçerli değildir.'],
    startedDaysAgo: 1,
    endsInDays: 120,
  },
  {
    business: 'Kahve Durağı',
    title: 'Sınav haftası: filtre kahvede ikincisi bedava',
    discountLabel: '2. bedava',
    description: 'Final haftası boyunca filtre kahvede ikinci bardak bizden.',
    conditions: [STUDENT_ID],
    code: 'FINAL2',
    startedDaysAgo: -2,
    endsInDays: 30,
    status: 'PENDING',
  },
  {
    business: 'Kahve Durağı',
    title: 'Hafta sonu brunch tabağı',
    discountLabel: '%10',
    description: 'Cumartesi ve pazar brunch tabağında indirim.',
    conditions: [],
    startedDaysAgo: -1,
    endsInDays: 40,
    status: 'REJECTED',
    rejectReason:
      'Koşullar eksik: hangi saatlerde geçerli olduğunu ve öğrenci kimliği şartını ekleyin.',
  },
  {
    business: 'Kahve Durağı',
    title: 'Yaz okulu limonata kampanyası',
    discountLabel: '%25',
    description: 'Yaz okulu boyunca ev yapımı limonatada indirim.',
    conditions: [STUDENT_ID],
    startedDaysAgo: 90,
    endsInDays: -30,
  },
];

/**
 * campaigns örnek verisi — Sahibi: Üye 5. Tekrar çalıştırılabilir: işletme varsa dokunmaz.
 * Kahve Durağı'nın sahibi isletme@firat.edu.tr; onay bekleyen, reddedilen ve süresi bitmiş
 * örnek kampanyaları da vardır.
 */
export async function seedCampaigns(prisma: PrismaClient): Promise<void> {
  if ((await prisma.business.count()) > 0) return;

  const users = await prisma.user.findMany({ select: { id: true, email: true } });
  const userId = (email: string) => users.find((u) => u.email === email)?.id;

  for (const sample of BUSINESSES) {
    const { owners, ...data } = sample;
    await prisma.business.create({
      data: {
        ...data,
        searchText: foldSearchText(`${data.name} ${data.address} ${data.description}`),
        owners: {
          create: (owners ?? []).flatMap((email) => {
            const id = userId(email);
            return id ? [{ userId: id }] : [];
          }),
        },
      },
    });
  }
  const businesses = await prisma.business.findMany({ select: { id: true, name: true } });
  const creatorId = userId('isletme@firat.edu.tr') ?? null;
  const now = Date.now();

  for (const sample of CAMPAIGNS) {
    const business = businesses.find((b) => b.name === sample.business);
    if (!business) continue;
    const status = sample.status ?? 'APPROVED';
    const startsAt = new Date(now - sample.startedDaysAgo * DAY);
    await prisma.campaign.create({
      data: {
        businessId: business.id,
        createdById: sample.business === 'Kahve Durağı' ? creatorId : null,
        title: sample.title,
        discountLabel: sample.discountLabel,
        description: sample.description,
        conditions: sample.conditions,
        code: sample.code ?? null,
        coverUrl: sample.cover ?? null,
        startsAt,
        endsAt: new Date(now + sample.endsInDays * DAY),
        status,
        submittedAt: status === 'DRAFT' ? null : new Date(now - 2 * DAY),
        reviewedAt: status === 'APPROVED' || status === 'REJECTED' ? new Date(now - DAY) : null,
        rejectReason: sample.rejectReason ?? null,
        searchText: foldSearchText(`${sample.title} ${sample.discountLabel} ${sample.description}`),
      },
    });
  }
}
