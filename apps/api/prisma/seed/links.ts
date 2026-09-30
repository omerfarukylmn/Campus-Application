import type { PrismaClient } from '../../src/generated/prisma/client.js';

/**
 * links örnek verisi — Sahibi: Üye 1. Tekrar çalıştırılabilir: tablo doluysa dokunmaz.
 * Adresler örnektir; Üye 1 üniversitenin gerçek adresleriyle günceller.
 */
export async function seedLinks(prisma: PrismaClient): Promise<void> {
  if ((await prisma.link.count()) > 0) return;

  await prisma.link.createMany({
    data: [
      { title: 'OBS', url: 'https://www.firat.edu.tr', icon: 'school', sortOrder: 0 },
      { title: 'UZEM', url: 'https://www.firat.edu.tr', icon: 'laptop', sortOrder: 1 },
      { title: 'Kütüphane', url: 'https://www.firat.edu.tr', icon: 'library', sortOrder: 2 },
      { title: 'Akademik takvim', url: 'https://www.firat.edu.tr', icon: 'calendar', sortOrder: 3 },
      { title: 'E-posta', url: 'https://www.firat.edu.tr', icon: 'mail', sortOrder: 4 },
    ],
  });
}
