import type { PrismaClient } from '../../src/generated/prisma/client.js';
import type { TargetType } from '../../src/generated/prisma/enums.js';

const HOUR = 60 * 60 * 1000;

interface SampleComment {
  author: string;
  rating?: number;
  body: string;
  tags?: string[];
  /** Şu andan kaç saat önce yazıldı */
  hoursAgo: number;
  /** "Faydalı" diyenler */
  helpful?: string[];
}

interface SampleTarget {
  type: TargetType;
  /** Hedef kaydın başlığı (etkinlik adı ...) */
  title: string;
  comments: SampleComment[];
}

const mail = (name: string) => `${name}@firat.edu.tr`;

/**
 * comments örnek verisi — Sahibi: Üye 6. Tekrar çalıştırılabilir: bir türün yorumu varsa o türe
 * dokunmaz. Yurt, yemek, mekân ... yorumları o modüller geldikçe aynı listeye eklenir.
 */
const SAMPLES: SampleTarget[] = [
  {
    type: 'EVENT',
    title: 'Yapay Zekâ ve Kariyer Söyleşisi',
    comments: [
      {
        author: 'zeynep.demir',
        rating: 5,
        body: 'Geçen yılki söyleşi çok verimliydi, bu yıl da kesin geliyorum.',
        tags: ['CONTENT', 'SPEAKERS'],
        hoursAgo: 3,
        helpful: ['ayse.yilmaz', 'mert.kaya'],
      },
      {
        author: 'mert.kaya',
        rating: 4,
        body: 'Amfi 2 çabuk doluyor, erken gelmenizi öneririm.',
        tags: ['VENUE'],
        hoursAgo: 26,
        helpful: ['ayse.yilmaz'],
      },
    ],
  },
  {
    type: 'EVENT',
    title: 'Kariyer Günleri',
    comments: [
      {
        author: 'ayse.yilmaz',
        rating: 5,
        body: 'Firmalarla birebir görüşme fırsatı çok iyiydi; CV’mi üç şirkete bıraktım.',
        tags: ['ORGANIZATION', 'CONTENT'],
        hoursAgo: 19 * 24,
        helpful: ['zeynep.demir'],
      },
      {
        author: 'zeynep.demir',
        rating: 3,
        body: 'İçerik güzeldi ama salon çok kalabalıktı, havalandırma yetersizdi.',
        tags: ['CONTENT'],
        hoursAgo: 19 * 24 + 5,
      },
      {
        author: 'mert.kaya',
        rating: 4,
        body: '',
        hoursAgo: 18 * 24,
      },
    ],
  },
  {
    type: 'EVENT',
    title: 'Bahar Şenliği Konseri',
    comments: [{ author: 'mert.kaya', body: 'Hangi gruplar sahne alacak, belli mi?', hoursAgo: 8 }],
  },
  {
    type: 'MEAL',
    title: 'Fırın tavuk',
    comments: [
      {
        author: 'ayse.yilmaz',
        rating: 5,
        body: 'Tavuk yumuşacıktı, porsiyon da yeterliydi.',
        tags: ['TASTE', 'PORTION'],
        hoursAgo: 5 * 24,
        helpful: ['zeynep.demir'],
      },
      {
        author: 'mert.kaya',
        rating: 4,
        body: 'Lezzetli ama biraz tuzluydu.',
        tags: ['TASTE'],
        hoursAgo: 5 * 24 + 1,
      },
    ],
  },
  {
    type: 'MEAL',
    title: 'Etli kuru fasulye',
    comments: [
      {
        author: 'zeynep.demir',
        rating: 5,
        body: 'Pilavla birlikte gayet doyurucu, 45,00 TL’ye değer.',
        tags: ['PORTION', 'PRICE'],
        hoursAgo: 7 * 24,
      },
    ],
  },
  {
    type: 'BUSINESS',
    title: 'Kahve Durağı',
    comments: [
      {
        author: 'mert.kaya',
        rating: 5,
        body: 'Ders çalışmak için kampüs dışındaki en sakin yer, indirim de güzel.',
        tags: ['PRICE', 'STAFF'],
        hoursAgo: 30,
        helpful: ['ayse.yilmaz'],
      },
      {
        author: 'zeynep.demir',
        rating: 4,
        body: 'Kahveleri güzel ama akşamları çok kalabalık oluyor.',
        tags: ['QUALITY'],
        hoursAgo: 72,
      },
    ],
  },
  {
    type: 'PLACE',
    title: 'Merkez Yemekhane',
    comments: [
      {
        author: 'mert.kaya',
        rating: 4,
        body: 'Öğle saatinde 10 dk sıra var ama yemekler sıcak ve doyurucu.',
        tags: ['STAFF', 'PRICE'],
        hoursAgo: 6,
        helpful: ['zeynep.demir'],
      },
      {
        author: 'zeynep.demir',
        rating: 5,
        body: '45,00 TL’ye dört kap yemek, kampüste en mantıklısı.',
        tags: ['PRICE', 'CLEAN'],
        hoursAgo: 50,
      },
    ],
  },
  {
    type: 'PLACE',
    title: 'Merkez Kütüphanesi',
    comments: [
      {
        author: 'zeynep.demir',
        rating: 4,
        body: 'Gece de açık olması çok iyi; sınav haftası erken gelmek lazım, yer kalmıyor.',
        tags: ['QUIET'],
        hoursAgo: 20,
      },
    ],
  },
  {
    type: 'TOUR',
    title: 'İlk gün turu',
    comments: [
      {
        author: 'mert.kaya',
        rating: 5,
        body: 'İlk hafta kaybolmamak için birebir; durağı ve öğrenci işlerini bu turla öğrendim.',
        tags: ['ROUTE', 'INFORMATIVE'],
        hoursAgo: 40,
      },
    ],
  },
  {
    type: 'EVENT',
    title: 'Hazar Gölü Doğa Yürüyüşü',
    comments: [
      {
        author: 'mert.kaya',
        body: 'Ucuz kablosuz kulaklık için profilime bakın, kampüse teslim!!!',
        hoursAgo: 2,
      },
    ],
  },
];

async function targetIdOf(prisma: PrismaClient, type: TargetType, title: string) {
  if (type === 'EVENT') {
    return (await prisma.event.findFirst({ where: { title }, select: { id: true } }))?.id;
  }
  if (type === 'MEAL') {
    return (await prisma.dish.findFirst({ where: { name: title }, select: { id: true } }))?.id;
  }
  if (type === 'BUSINESS') {
    return (await prisma.business.findFirst({ where: { name: title }, select: { id: true } }))?.id;
  }
  if (type === 'PLACE') {
    return (await prisma.place.findFirst({ where: { name: title }, select: { id: true } }))?.id;
  }
  if (type === 'TOUR') {
    return (await prisma.tour.findFirst({ where: { title }, select: { id: true } }))?.id;
  }
  return undefined;
}

export async function seedComments(prisma: PrismaClient): Promise<void> {
  const users = new Map(
    (await prisma.user.findMany({ select: { id: true, email: true } })).map((u) => [u.email, u.id]),
  );
  const now = Date.now();
  for (const type of new Set(SAMPLES.map((s) => s.type))) {
    if ((await prisma.comment.count({ where: { targetType: type } })) > 0) continue;
    for (const target of SAMPLES.filter((s) => s.type === type)) {
      const targetId = await targetIdOf(prisma, type, target.title);
      if (!targetId) continue;
      for (const sample of target.comments) {
        const authorId = users.get(mail(sample.author));
        if (!authorId) continue;
        const voters = (sample.helpful ?? []).flatMap((name) => users.get(mail(name)) ?? []);
        await prisma.comment.create({
          data: {
            targetType: type,
            targetId,
            authorId,
            rating: sample.rating ?? null,
            body: sample.body,
            tags: sample.tags ?? [],
            helpfulCount: voters.length,
            createdAt: new Date(now - sample.hoursAgo * HOUR),
            helpfulVotes: { create: voters.map((userId) => ({ userId })) },
          },
        });
      }
    }
  }
}
