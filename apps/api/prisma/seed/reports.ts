import type { PrismaClient } from '../../src/generated/prisma/client.js';

/**
 * reports örnek verisi — Sahibi: Üye 6. Moderasyon kuyruğunda bir satır görünsün diye reklam
 * içerikli örnek yoruma iki şikayet. Tekrar çalıştırılabilir: tablo doluysa dokunmaz.
 */
export async function seedReports(prisma: PrismaClient): Promise<void> {
  if ((await prisma.report.count()) > 0) return;
  const spam = await prisma.comment.findFirst({
    where: { body: { startsWith: 'Ucuz kablosuz kulaklık' } },
    select: { id: true },
  });
  if (!spam) return;
  const reporters = await prisma.user.findMany({
    where: { email: { in: ['ayse.yilmaz@firat.edu.tr', 'zeynep.demir@firat.edu.tr'] } },
    select: { id: true, email: true },
  });
  await prisma.report.createMany({
    data: reporters.map((reporter, i) => ({
      targetType: 'COMMENT' as const,
      targetId: spam.id,
      reporterId: reporter.id,
      reason: 'SPAM' as const,
      note: i === 0 ? null : 'Etkinlikle ilgisi yok, reklam yapıyor.',
    })),
  });
}
