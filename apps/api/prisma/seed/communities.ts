import { foldSearchText, Role } from '@kampus/shared';
import type { PrismaClient } from '../../src/generated/prisma/client.js';
import type { CommunityCategory } from '../../src/generated/prisma/enums.js';

interface SampleCommunity {
  name: string;
  category: CommunityCategory;
  foundedYear: number;
  instagram?: string;
  description: string;
  /** Yönetici olarak atanacak örnek kullanıcının e-postası */
  manager?: string;
  /** Takip eden örnek kullanıcılar */
  followers: string[];
}

/** Örnek topluluklar; adlar ve açıklamalar örnektir. */
const SAMPLES: SampleCommunity[] = [
  {
    name: 'IEEE Fırat',
    category: 'TECHNOLOGY',
    foundedYear: 2009,
    instagram: 'ieeefirat',
    description:
      'Elektrik, elektronik ve bilgisayar alanında atölyeler, teknik geziler ve kariyer söyleşileri düzenliyoruz.',
    manager: 'kulup@firat.edu.tr',
    followers: ['ayse.yilmaz@firat.edu.tr', 'zeynep.demir@firat.edu.tr'],
  },
  {
    name: 'Müzik Topluluğu',
    category: 'ARTS',
    foundedYear: 2001,
    description:
      'Konserler, akustik geceler ve enstrüman atölyeleriyle kampüste müziği yaşatıyoruz.',
    followers: ['ayse.yilmaz@firat.edu.tr'],
  },
  {
    name: 'Dağcılık Kulübü',
    category: 'NATURE',
    foundedYear: 1998,
    description:
      'Doğa yürüyüşleri, kamp ve tırmanış eğitimleriyle Elazığ ve çevresini keşfediyoruz.',
    followers: ['mert.kaya@firat.edu.tr'],
  },
  {
    name: 'Tiyatro Topluluğu',
    category: 'ARTS',
    foundedYear: 2005,
    description:
      'Her dönem en az bir oyun sahneliyor, okuma tiyatroları ve doğaçlama atölyeleri yapıyoruz.',
    followers: [],
  },
  {
    name: 'Satranç Kulübü',
    category: 'GAMES',
    foundedYear: 2012,
    description:
      'Haftalık antrenmanlar, kampüs içi turnuvalar ve üniversiteler arası maçlar düzenliyoruz.',
    followers: ['mert.kaya@firat.edu.tr'],
  },
];

/**
 * communities örnek verisi — Sahibi: Üye 3. Tekrar çalıştırılabilir: tablo doluysa dokunmaz.
 * kulup@firat.edu.tr IEEE Fırat'ın yöneticisi olur (COMMUNITY_MANAGER rolü seed/users.ts'te verilir).
 */
export async function seedCommunities(prisma: PrismaClient): Promise<void> {
  if ((await prisma.community.count()) > 0) return;

  const emails = [...new Set(SAMPLES.flatMap((s) => [...s.followers, s.manager ?? '']))];
  const users = await prisma.user.findMany({
    where: { email: { in: emails } },
    select: { id: true, email: true, roles: true },
  });
  const idOf = (email: string) => users.find((u) => u.email === email)?.id;

  for (const sample of SAMPLES) {
    const community = await prisma.community.create({
      data: {
        name: sample.name,
        category: sample.category,
        foundedYear: sample.foundedYear,
        instagram: sample.instagram ?? null,
        description: sample.description,
        searchText: foldSearchText(`${sample.name} ${sample.description}`),
      },
    });
    const managerId = sample.manager ? idOf(sample.manager) : undefined;
    if (managerId) {
      await prisma.communityManager.create({
        data: { communityId: community.id, userId: managerId },
      });
      await prisma.userRole.createMany({
        data: [{ userId: managerId, role: Role.COMMUNITY_MANAGER }],
        skipDuplicates: true,
      });
    }
    const followerIds = sample.followers.map(idOf).filter((id): id is string => !!id);
    await prisma.communityFollower.createMany({
      data: followerIds.map((userId) => ({ communityId: community.id, userId })),
    });
  }
}
