import { REPORT_REASONS, REPORT_RULES } from '@kampus/shared';
import type { AuditService } from '../../common/index.js';
import { ReportReason } from '../../generated/prisma/enums.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { NotificationsService } from '../notifications/notifications.service.js';
import { type ReportTargetPreview, ReportTargetRegistry } from './report-targets.registry.js';
import { ReportsErrorCode } from './reports.errors.js';
import { AUTO_HIDE_REASON, ReportsService } from './reports.service.js';

const reporter = { id: 'r1', roles: [] };
const preview = (overrides: Partial<ReportTargetPreview> = {}): ReportTargetPreview => ({
  title: 'Arduino Atölyesi',
  body: 'Reklam!',
  rating: null,
  authorId: 'a1',
  authorName: 'Mert Kaya',
  route: '/events/e1',
  state: 'VISIBLE',
  autoHidden: false,
  hiddenReason: null,
  createdAt: new Date('2026-10-06T10:00:00Z'),
  ...overrides,
});

function setup(current = preview()) {
  const prisma = {
    report: {
      findUnique: vi.fn().mockResolvedValue(null),
      findMany: vi.fn().mockResolvedValue([]),
      create: vi.fn().mockResolvedValue({}),
      update: vi.fn().mockResolvedValue({}),
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      updateManyAndReturn: vi.fn().mockResolvedValue([{ reporterId: 'r1' }, { reporterId: 'r2' }]),
      count: vi.fn().mockResolvedValue(1),
      groupBy: vi.fn().mockResolvedValue([]),
    },
  };
  const provider = {
    type: 'COMMENT' as const,
    preview: vi.fn(async (ids: string[]) => new Map(ids.map((id) => [id, current]))),
    hide: vi.fn(),
    restore: vi.fn(),
  };
  const registry = new ReportTargetRegistry();
  registry.register(provider);
  const audit = { log: vi.fn() };
  const notifications = { notify: vi.fn() };
  const service = new ReportsService(
    prisma as unknown as PrismaService,
    audit as unknown as AuditService,
    notifications as unknown as NotificationsService,
    registry,
  );
  return { prisma, provider, audit, notifications, service };
}

const dto = { targetType: 'COMMENT' as const, targetId: 'c1', reason: 'SPAM' as const };

describe('ReportsService', () => {
  it('şikayet nedenleri Prisma enum’uyla birebir aynı', () => {
    expect([...REPORT_REASONS].sort()).toEqual(Object.values(ReportReason).sort());
  });

  it('şikayet açar; aynı kişinin açık şikayeti tekrar açılmaz', async () => {
    const { prisma, service } = setup();
    await expect(service.create(dto, reporter)).resolves.toEqual({ alreadyReported: false });
    expect(prisma.report.create.mock.calls[0][0].data).toMatchObject({
      targetType: 'COMMENT',
      targetId: 'c1',
      reporterId: 'r1',
      reason: 'SPAM',
      note: null,
    });
    prisma.report.findUnique.mockResolvedValueOnce({ id: 'x', status: 'OPEN' });
    await expect(service.create(dto, reporter)).resolves.toEqual({ alreadyReported: true });
  });

  it('sonuçlanmış şikayet yeniden açılır', async () => {
    const { prisma, service } = setup();
    prisma.report.findUnique.mockResolvedValueOnce({ id: 'x', status: 'DISMISSED' });
    await service.create({ ...dto, reason: 'INSULT' }, reporter);
    expect(prisma.report.update.mock.calls[0][0]).toMatchObject({
      where: { id: 'x' },
      data: { status: 'OPEN', reason: 'INSULT', resolution: null },
    });
  });

  it('kendi içeriği, silinmiş içerik ve açıklamasız "Diğer" reddedilir', async () => {
    await expect(
      setup(preview({ authorId: 'r1' })).service.create(dto, reporter),
    ).rejects.toMatchObject({
      code: ReportsErrorCode.REPORT_OWN_CONTENT,
    });
    await expect(
      setup(preview({ state: 'DELETED' })).service.create(dto, reporter),
    ).rejects.toMatchObject({
      code: ReportsErrorCode.REPORT_TARGET_NOT_FOUND,
    });
    await expect(
      setup().service.create({ ...dto, reason: 'OTHER', note: 'kısa' }, reporter),
    ).rejects.toMatchObject({ code: ReportsErrorCode.REPORT_NOTE_REQUIRED });
    await expect(
      setup().service.create({ ...dto, targetType: 'LISTING' }, reporter),
    ).rejects.toMatchObject({ code: ReportsErrorCode.REPORT_TARGET_UNSUPPORTED });
  });

  it(`${REPORT_RULES.AUTO_HIDE_THRESHOLD}. şikayette içerik kendiliğinden gizlenir`, async () => {
    const { prisma, provider, audit, service } = setup();
    prisma.report.count.mockResolvedValue(REPORT_RULES.AUTO_HIDE_THRESHOLD - 1);
    await service.create(dto, reporter);
    expect(provider.hide).not.toHaveBeenCalled();
    prisma.report.count.mockResolvedValue(REPORT_RULES.AUTO_HIDE_THRESHOLD);
    await service.create(dto, reporter);
    expect(provider.hide).toHaveBeenCalledWith('c1', AUTO_HIDE_REASON, null);
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'reports.auto_hide' }),
    );
  });

  it('kaldır: sağlayıcı gizler, açık şikayetler ACTIONED, şikayet edenlere bildirim', async () => {
    const { prisma, provider, audit, notifications, service } = setup();
    prisma.report.findMany.mockResolvedValue([]);
    await service.hide('COMMENT', 'c1', 'Reklam içeriği yasaktır.', 'mod');
    expect(provider.hide).toHaveBeenCalledWith('c1', 'Reklam içeriği yasaktır.', 'mod');
    expect(prisma.report.updateManyAndReturn.mock.calls[0][0].data).toMatchObject({
      status: 'ACTIONED',
      resolvedById: 'mod',
      resolution: 'Reklam içeriği yasaktır.',
    });
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'reports.hide',
        meta: { reason: 'Reklam içeriği yasaktır.', reports: 2 },
      }),
    );
    expect(notifications.notify).toHaveBeenCalledWith(
      ['r1', 'r2'],
      expect.objectContaining({ type: 'SYSTEM', title: 'Şikayetin sonuçlandı' }),
    );
  });

  it('sorun yok: otomatik gizleneni geri açar; açık şikayet yoksa 409', async () => {
    const { prisma, provider, notifications, service } = setup(
      preview({ state: 'HIDDEN', autoHidden: true }),
    );
    await service.dismiss('COMMENT', 'c1', undefined, 'mod');
    expect(provider.restore).toHaveBeenCalledWith('c1', 'mod');
    expect(notifications.notify).toHaveBeenCalledWith(
      ['r1', 'r2'],
      expect.objectContaining({ title: 'Şikayetin incelendi' }),
    );
    prisma.report.updateManyAndReturn.mockResolvedValueOnce([]);
    await expect(service.dismiss('COMMENT', 'c1', undefined, 'mod')).rejects.toMatchObject({
      code: ReportsErrorCode.REPORT_NOT_OPEN,
    });
  });

  it('moderatörün kaldırdığı içerik "sorun yok" ile geri açılmaz', async () => {
    const { provider, service } = setup(preview({ state: 'HIDDEN', autoHidden: false }));
    await service.dismiss('COMMENT', 'c1', 'not', 'mod');
    expect(provider.restore).not.toHaveBeenCalled();
  });

  it('geri al: yalnızca gizli içerik', async () => {
    await expect(setup().service.restore('COMMENT', 'c1', 'mod')).rejects.toMatchObject({
      code: ReportsErrorCode.REPORT_TARGET_NOT_HIDDEN,
    });
    const { prisma, provider, service } = setup(preview({ state: 'HIDDEN' }));
    await service.restore('COMMENT', 'c1', 'mod');
    expect(provider.restore).toHaveBeenCalledWith('c1', 'mod');
    expect(prisma.report.updateMany.mock.calls[0][0].data).toMatchObject({ status: 'DISMISSED' });
  });

  it('kuyruk: içerik başına satır, nedenler çoktan aza', async () => {
    const { prisma, service } = setup();
    const at = new Date('2026-10-06T10:00:00Z');
    prisma.report.groupBy
      .mockResolvedValueOnce([
        {
          targetType: 'COMMENT',
          targetId: 'c1',
          _count: { _all: 3 },
          _min: { createdAt: at },
          _max: { createdAt: at },
        },
      ])
      .mockResolvedValueOnce([{ targetType: 'COMMENT', targetId: 'c1' }])
      .mockResolvedValueOnce([
        { targetType: 'COMMENT', targetId: 'c1', reason: 'INSULT', _count: { _all: 1 } },
        { targetType: 'COMMENT', targetId: 'c1', reason: 'SPAM', _count: { _all: 2 } },
      ]);
    const page = await service.adminQueue({ page: 1, limit: 20, skip: 0 } as never);
    expect(page.meta.total).toBe(1);
    expect(page.items[0]).toMatchObject({
      status: 'OPEN',
      reportCount: 3,
      reasons: [
        { reason: 'SPAM', count: 2 },
        { reason: 'INSULT', count: 1 },
      ],
      preview: { title: 'Arduino Atölyesi', authorName: 'Mert Kaya' },
    });
  });
});
