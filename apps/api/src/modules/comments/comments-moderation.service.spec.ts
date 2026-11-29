import type { PrismaService } from '../../prisma/prisma.service.js';
import type { NotificationsService } from '../notifications/notifications.service.js';
import { ReportTargetRegistry } from '../reports/report-targets.registry.js';
import type { ReportsService } from '../reports/reports.service.js';
import { CommentTargetRegistry } from './comment-targets.registry.js';
import { CommentsModerationService } from './comments-moderation.service.js';

const now = new Date('2026-10-06T12:00:00Z');
const row = (overrides: Record<string, unknown> = {}) => ({
  id: 'c1',
  targetType: 'EVENT',
  targetId: 'e1',
  authorId: 'a1',
  rating: null,
  body: 'Reklam!',
  tags: [],
  helpfulCount: 0,
  editedAt: null,
  hiddenAt: null,
  hiddenReason: null,
  hiddenById: null,
  createdAt: now,
  updatedAt: now,
  deletedAt: null,
  author: { id: 'a1', fullName: 'Mert Kaya', email: 'mert.kaya@firat.edu.tr' },
  ...overrides,
});

function setup() {
  const prisma = {
    comment: {
      findMany: vi.fn().mockResolvedValue([row()]),
      findFirst: vi.fn().mockResolvedValue(row()),
      findUnique: vi.fn().mockResolvedValue(row()),
      count: vi.fn().mockResolvedValue(1),
      update: vi.fn().mockResolvedValue(row()),
    },
  };
  const reportTargets = new ReportTargetRegistry();
  const commentTargets = new CommentTargetRegistry();
  commentTargets.register({
    type: 'EVENT',
    resolve: async (ids) =>
      new Map(
        ids.map((id) => [id, { title: 'Hazar Yürüyüşü', route: `/events/${id}`, ownerIds: [] }]),
      ),
  });
  const notifications = { notify: vi.fn() };
  const reports = { openCounts: vi.fn().mockResolvedValue(new Map([['c1', 2]])) };
  const service = new CommentsModerationService(
    prisma as unknown as PrismaService,
    reportTargets,
    commentTargets,
    notifications as unknown as NotificationsService,
    reports as unknown as ReportsService,
  );
  return { prisma, reportTargets, notifications, service };
}

describe('CommentsModerationService', () => {
  it('yorumu şikayet edilebilir içerik olarak kaydeder', () => {
    const { reportTargets, service } = setup();
    service.onModuleInit();
    expect(reportTargets.get('COMMENT')).toBe(service);
  });

  it('önizleme: hedef adı, yazar, durum', async () => {
    const { prisma, service } = setup();
    prisma.comment.findMany.mockResolvedValue([
      row(),
      row({ id: 'c2', hiddenAt: now }),
      row({ id: 'c3', deletedAt: now }),
    ]);
    const map = await service.preview(['c1', 'c2', 'c3']);
    expect(map.get('c1')).toMatchObject({
      title: 'Hazar Yürüyüşü',
      authorName: 'Mert Kaya',
      route: '/events/e1',
      state: 'VISIBLE',
    });
    expect(map.get('c2')).toMatchObject({ state: 'HIDDEN', autoHidden: true });
    expect(map.get('c3')?.state).toBe('DELETED');
  });

  it('moderatör kaldırınca yazara gerekçe gider; otomatik gizlemede gitmez', async () => {
    const { prisma, notifications, service } = setup();
    await service.hide('c1', 'Reklam içeriği yasaktır.', 'mod');
    expect(prisma.comment.update.mock.calls[0][0].data).toMatchObject({
      hiddenReason: 'Reklam içeriği yasaktır.',
      hiddenById: 'mod',
    });
    expect(notifications.notify).toHaveBeenCalledWith(
      ['a1'],
      expect.objectContaining({
        type: 'SYSTEM',
        title: 'Yorumun kaldırıldı',
        body: 'Hazar Yürüyüşü: Reklam içeriği yasaktır.',
      }),
    );
    notifications.notify.mockClear();
    await service.hide('c1', 'eşik', null);
    expect(notifications.notify).not.toHaveBeenCalled();
  });

  it('geri alınca yalnızca moderatörün kaldırdığı yorumun yazarına bildirir', async () => {
    const { prisma, notifications, service } = setup();
    prisma.comment.findUnique.mockResolvedValueOnce(row({ hiddenAt: now, hiddenById: null }));
    await service.restore('c1', 'mod');
    expect(notifications.notify).not.toHaveBeenCalled();
    prisma.comment.findUnique.mockResolvedValueOnce(row({ hiddenAt: now, hiddenById: 'mod' }));
    await service.restore('c1', 'mod');
    expect(notifications.notify).toHaveBeenCalledWith(
      ['a1'],
      expect.objectContaining({ title: 'Yorumun yeniden yayında', route: '/events/e1' }),
    );
  });

  it('panel listesi: hedef adı ve açık şikayet sayısı; Türkçe büyük harf araması', async () => {
    const { prisma, service } = setup();
    const page = await service.adminList({
      page: 1,
      limit: 20,
      skip: 0,
      search: 'KULAKLIK',
    } as never);
    expect(page.items[0]).toMatchObject({
      target: { title: 'Hazar Yürüyüşü' },
      openReportCount: 2,
      author: { email: 'mert.kaya@firat.edu.tr' },
    });
    const where = prisma.comment.findMany.mock.calls[0][0].where;
    expect(JSON.stringify(where)).toContain('kulaklık');
  });
});
