import { foldSearchText } from '@kampus/shared';
import type { PrismaClient } from '../../src/generated/prisma/client.js';
import type { ApprovalStatus, EventCategory } from '../../src/generated/prisma/enums.js';
import { istanbulDayStart } from '../../src/modules/events/date-range.js';

const DAY = 24 * 60 * 60 * 1000;
const img = (id: string) => `https://images.unsplash.com/${id}?w=1200&h=675&fit=crop&auto=format`;

interface SampleEvent {
  community: string;
  title: string;
  category: EventCategory;
  /** Bugünden kaç gün sonra ve İstanbul saatiyle [başlangıç, bitiş] ("19:00") */
  day: number;
  hours: [string, string];
  location: string;
  capacity?: number;
  priceKurus?: number;
  cover?: string;
  description: string;
  status?: ApprovalStatus;
  rejectReason?: string;
  attendees?: string[];
}

const SAMPLES: SampleEvent[] = [
  {
    community: 'IEEE Fırat',
    title: 'Kahve ve Kod Buluşması',
    category: 'SOCIAL',
    day: 0,
    hours: ['now+3', 'now+5'],
    location: 'Teknoloji Fak. Kafeterya',
    description:
      'Haftalık buluşmamızda yan projelerimizi konuşuyor, takıldığımız yerlerde birbirimize yardım ediyoruz. Bilgisayarını getir!',
    attendees: ['mert.kaya@firat.edu.tr'],
  },
  {
    community: 'Müzik Topluluğu',
    title: 'Bahar Şenliği Konseri',
    category: 'CONCERT',
    day: 2,
    hours: ['19:00', '22:00'],
    location: 'Atatürk Kültür Merkezi (AKM)',
    capacity: 1500,
    cover: img('photo-1501281668745-f7f57925c3b4'),
    description:
      'Kampüs gruplarının sahne alacağı açık hava konseri. Kapılar 18:30’da açılır; öğrenci kimliğiyle giriş ücretsizdir.',
    attendees: ['ayse.yilmaz@firat.edu.tr'],
  },
  {
    community: 'IEEE Fırat',
    title: 'Yapay Zekâ ve Kariyer Söyleşisi',
    category: 'TALK',
    day: 4,
    hours: ['14:00', '16:00'],
    location: 'Mühendislik Fak. Amfi 2',
    capacity: 250,
    cover: img('photo-1540575467063-178a50c2df87'),
    description:
      'Yapay zekâ alanında çalışan mezunlarımız sektördeki ilk yıllarını, staj süreçlerini ve öğrencilerin şimdiden neler yapabileceğini anlatıyor. Söyleşi sonunda soru-cevap ve çay ikramı var.',
    attendees: ['ayse.yilmaz@firat.edu.tr', 'mert.kaya@firat.edu.tr'],
  },
  {
    community: 'Dağcılık Kulübü',
    title: 'Hazar Gölü Doğa Yürüyüşü',
    category: 'TRIP',
    day: 6,
    hours: ['08:30', '17:00'],
    location: 'Rektörlük önü buluşma',
    capacity: 60,
    priceKurus: 25000,
    cover: img('photo-1551632811-561732d1e306'),
    description:
      'Hazar Gölü çevresinde 12 km’lik orta zorlukta bir yürüyüş. Ücrete ulaşım ve öğle yemeği dahildir; rahat ayakkabı ve su getirin.',
  },
  {
    community: 'Satranç Kulübü',
    title: 'Kampüs Satranç Turnuvası',
    category: 'SPORTS',
    day: 9,
    hours: ['10:00', '18:00'],
    location: 'Merkez Kütüphanesi',
    capacity: 64,
    cover: img('photo-1529699211952-734e80c4d42b'),
    description:
      'İsviçre sistemi, 7 tur, 15+10 tempo. Tüm seviyelere açık; ilk üçe kupa ve kitap hediyesi var.',
  },
  {
    community: 'IEEE Fırat',
    title: 'Arduino ile IoT Atölyesi',
    category: 'WORKSHOP',
    day: 12,
    hours: ['13:00', '17:00'],
    location: 'Teknoloji Fak. B Blok Lab 3',
    capacity: 30,
    description:
      'Sensörlerden veri okuyup buluta gönderen küçük bir proje yapıyoruz. Malzemeler kulüpten; dizüstü bilgisayar getirmen yeterli.',
  },
  {
    community: 'Tiyatro Topluluğu',
    title: 'Hamlet Okuma Tiyatrosu',
    category: 'THEATER',
    day: 15,
    hours: ['19:30', '21:30'],
    location: 'Mustafa Temizer Konferans Salonu',
    capacity: 300,
    description:
      'Topluluğumuzun bu dönemki okuma tiyatrosu. Gösteri sonrası oyuncularla söyleşi yapılacaktır.',
  },
  {
    community: 'IEEE Fırat',
    title: 'Kariyer Günleri',
    category: 'TALK',
    day: -20,
    hours: ['10:00', '17:00'],
    location: 'Atatürk Kültür Merkezi (AKM)',
    description: 'Bölge firmalarının staj ve iş olanaklarını tanıttığı kariyer günleri.',
  },
  {
    community: 'IEEE Fırat',
    title: 'Robotik Yarışması Tanıtımı',
    category: 'TALK',
    day: 20,
    hours: ['13:00', '14:30'],
    location: 'Mühendislik Fak. Amfi 1',
    capacity: 150,
    description:
      'Bahar dönemindeki ulusal robotik yarışmasına katılacak takımlar için tanıtım ve ekip kurma toplantısı.',
    status: 'PENDING',
  },
  {
    community: 'IEEE Fırat',
    title: 'Siber Güvenlik CTF Gecesi',
    category: 'WORKSHOP',
    day: 25,
    hours: ['20:00', '23:59'],
    location: 'Teknoloji Fak. B Blok Lab 1',
    capacity: 40,
    description:
      'Takımlar halinde bayrak yakalama yarışması. Başlangıç seviyesine uygun ısınma soruları da olacak.',
    status: 'REJECTED',
    rejectReason: 'Salon rezervasyon belgesi eksik. Belgeyi ekleyip yeniden gönderebilirsin.',
  },
  {
    community: 'IEEE Fırat',
    title: 'Bahar Teknik Gezisi',
    category: 'TRIP',
    day: 40,
    hours: ['08:00', '20:00'],
    location: 'Rektörlük önü buluşma',
    description:
      'Bölgedeki bir enerji santraline teknik gezi. Program netleşince onaya gönderilecek.',
    status: 'DRAFT',
  },
];

/**
 * "19:00" → o günün İstanbul saati; "now+3" → şu andan 3 saat sonra. Başlangıç saati gece
 * yarısını geçecekse bugün içinde kalsın diye kalan sürenin ortasına çekilir ("Bugün" süzgeci).
 */
function at(day: number, time: string, now: Date, start = false): Date {
  if (time.startsWith('now+')) {
    const later = now.getTime() + Number(time.slice(4)) * 3600_000;
    if (!start) return new Date(later);
    const dayEnd = istanbulDayStart(now).getTime() + DAY;
    return new Date(Math.min(later, now.getTime() + (dayEnd - now.getTime()) / 2));
  }
  const [h, m] = time.split(':').map(Number);
  return new Date(
    istanbulDayStart(now).getTime() + day * DAY + ((h ?? 0) * 60 + (m ?? 0)) * 60_000,
  );
}

/** Örnek etkinlik yerlerinin haritadaki karşılığı (places örnek verisindeki adlar) */
const PLACE_OF: Record<string, string> = {
  'Teknoloji Fak. Kafeterya': 'Teknoloji Fakültesi',
  'Teknoloji Fak. B Blok Lab 1': 'Teknoloji Fakültesi',
  'Teknoloji Fak. B Blok Lab 3': 'Teknoloji Fakültesi',
  'Atatürk Kültür Merkezi (AKM)': 'Atatürk Kültür Merkezi (AKM)',
  'Mühendislik Fak. Amfi 1': 'Mühendislik Fakültesi',
  'Mühendislik Fak. Amfi 2': 'Mühendislik Fakültesi',
  'Rektörlük önü buluşma': 'Rektörlük',
  'Merkez Kütüphanesi': 'Merkez Kütüphanesi',
  'Mustafa Temizer Konferans Salonu': 'Mustafa Temizer Konferans Salonu',
};

/**
 * events örnek verisi — Sahibi: Üye 3. Tekrar çalıştırılabilir: tablo doluysa dokunmaz.
 * Tarihler çalıştırıldığı güne göre ayarlanır (bugün, bu hafta sonu, gelecek ay ... görünsün diye).
 */
export async function seedEvents(prisma: PrismaClient): Promise<void> {
  if ((await prisma.event.count()) > 0) return;
  const communities = await prisma.community.findMany({ select: { id: true, name: true } });
  const attendeeEmails = [...new Set(SAMPLES.flatMap((s) => s.attendees ?? []))];
  const users = await prisma.user.findMany({
    where: { email: { in: [...attendeeEmails, 'kulup@firat.edu.tr'] } },
    select: { id: true, email: true },
  });
  const userId = (email: string) => users.find((u) => u.email === email)?.id;
  const creatorId = userId('kulup@firat.edu.tr') ?? null;
  const now = new Date();
  // Etkinlik yeri → haritadaki nokta ("Haritada göster" ve "Yol tarifi" için; places önce yüklenir)
  const places = await prisma.place.findMany({
    where: { name: { in: [...new Set(Object.values(PLACE_OF))] }, deletedAt: null },
    select: { id: true, name: true },
  });
  const placeIdOf = (location: string) => {
    const name = PLACE_OF[location];
    return places.find((p) => p.name === name)?.id ?? null;
  };

  for (const sample of SAMPLES) {
    const community = communities.find((c) => c.name === sample.community);
    if (!community) continue;
    const status = sample.status ?? 'APPROVED';
    const attendees = (sample.attendees ?? []).map(userId).filter((id): id is string => !!id);
    await prisma.event.create({
      data: {
        communityId: community.id,
        createdById: creatorId,
        title: sample.title,
        description: sample.description,
        category: sample.category,
        startsAt: at(sample.day, sample.hours[0], now, true),
        endsAt: at(sample.day, sample.hours[1], now),
        location: sample.location,
        placeId: placeIdOf(sample.location),
        capacity: sample.capacity ?? null,
        priceKurus: sample.priceKurus ?? null,
        coverUrl: sample.cover ?? null,
        status,
        submittedAt: status === 'DRAFT' ? null : new Date(now.getTime() - 2 * DAY),
        reviewedAt:
          status === 'APPROVED' || status === 'REJECTED' ? new Date(now.getTime() - DAY) : null,
        rejectReason: sample.rejectReason ?? null,
        attendeeCount: attendees.length,
        searchText: foldSearchText(
          `${sample.title} ${sample.location} ${community.name} ${sample.description}`,
        ),
        attendees: { create: attendees.map((id) => ({ userId: id })) },
      },
    });
  }
}
