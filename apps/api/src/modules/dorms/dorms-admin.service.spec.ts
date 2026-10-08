import type { AuditService } from '../../common/index.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { NotificationsService } from '../notifications/notifications.service.js';
import type { RolesService } from '../roles/roles.service.js';
import { DormsAdminService, MANAGER_PRICE_SOURCE } from './dorms-admin.service.js';
import { DormsErrorCode } from './dorms.errors.js';
import type { DormsService } from './dorms.service.js';

const dorm = {
  id: 'd1',
  name: 'Özel TAN',
  type: 'PRIVATE',
  gender: 'FEMALE',
  description: '',
  phone: null,
  email: null,
  website: null,
  amenities: [],
  priceNote: null,
  hasVacancy: null,
  photos: [],
  rooms: [],
  deletedAt: null,
};
const changes = {
  description: 'Yeni',
  phone: null,
  email: null,
  website: null,
  amenities: ['WIFI'],
  priceNote: '10 ay',
  hasVacancy: true,
  photos: [],
  rooms: [
    {
      id: '',
      name: '2 kişilik',
      description: '',
      capacity: 2,
      priceKurus: 900_000,
      isAvailable: true,
    },
  ],
};
const pending = { id: 'r1', dormId: 'd1', authorId: 'm1', status: 'PENDING', changes, dorm };

function setup() {
  const prisma = {
    dorm: { findFirst: vi.fn().mockResolvedValue(dorm), update: vi.fn() },
    dormManager: {
      deleteMany: vi.fn(),
      createMany: vi.fn(),
      count: vi.fn().mockResolvedValue(0),
    },
    dormRevision: {
      findUnique: vi.fn().mockResolvedValue(pending),
      findUniqueOrThrow: vi.fn().mockResolvedValue({
        ...pending,
        status: 'APPROVED',
        rejectReason: null,
        reviewedAt: new Date(),
        createdAt: new Date(),
        author: null,
      }),
      update: vi.fn(),
    },
    user: { findMany: vi.fn().mockResolvedValue([{ id: 'new' }, { id: 'm1' }]) },
    kykTariff: {
      upsert: vi.fn(async ({ create }: { create: Record<string, unknown> }) => ({
        ...create,
        updatedAt: new Date(),
      })),
    },
    $transaction: vi.fn((ops: unknown[]) => Promise.all(ops)),
  };
  const dorms = {
    managerIds: vi.fn().mockResolvedValue(['old', 'm1']),
    viewContext: vi
      .fn()
      .mockResolvedValue({ tariff: null, ratings: new Map(), savedIds: new Set() }),
  };
  const roles = { grant: vi.fn(), revoke: vi.fn() };
  const notifications = { notify: vi.fn() };
  const service = new DormsAdminService(
    prisma as unknown as PrismaService,
    dorms as unknown as DormsService,
    roles as unknown as RolesService,
    { log: vi.fn() } as unknown as AuditService,
    notifications as unknown as NotificationsService,
  );
  vi.spyOn(service, 'findOne').mockResolvedValue({} as never);
  return { prisma, roles, notifications, service };
}

describe('DormsAdminService', () => {
  it('yetkili ata: yeniye DORM_MANAGER ve bildirim, çıkana (başka yurdu yoksa) rol geri', async () => {
    const { roles, notifications, service } = setup();
    await service.setManagers('d1', ['new', 'm1'], 'admin');
    expect(roles.grant).toHaveBeenCalledWith('new', 'DORM_MANAGER', 'admin');
    expect(roles.revoke).toHaveBeenCalledWith('old', 'DORM_MANAGER', 'admin');
    expect(roles.revoke).not.toHaveBeenCalledWith('m1', expect.anything(), expect.anything());
    expect(notifications.notify).toHaveBeenCalledWith(['new'], expect.any(Object));
  });

  it('onay: bilgiler ve odalar yurda uygulanır, kaynak "Yurt yetkilisi"', async () => {
    const { prisma, notifications, service } = setup();
    const now = new Date('2026-10-07T10:00:00Z');
    await service.approve('r1', 'mod', now);
    const data = prisma.dorm.update.mock.calls[0]?.[0].data;
    expect(data).toMatchObject({
      description: 'Yeni',
      amenities: ['WIFI'],
      hasVacancy: true,
      pricesUpdatedAt: now,
      priceSource: MANAGER_PRICE_SOURCE,
      rooms: { deleteMany: {}, createMany: { data: [{ name: '2 kişilik', priceKurus: 900_000 }] } },
    });
    expect(prisma.dormRevision.update.mock.calls[0]?.[0].data).toMatchObject({
      status: 'APPROVED',
      reviewedById: 'mod',
    });
    // talebi gönderen ve diğer yetkili, tekrar etmeden
    expect(notifications.notify.mock.calls[0]?.[0]).toEqual(['m1', 'old']);
  });

  it('sonuçlanmış talep yeniden onaylanamaz', async () => {
    const { prisma, service } = setup();
    prisma.dormRevision.findUnique.mockResolvedValue({ ...pending, status: 'REJECTED' });
    await expect(service.approve('r1', 'mod')).rejects.toMatchObject({
      code: DormsErrorCode.DORM_REVISION_NOT_PENDING,
    });
  });

  it('red: gerekçe kaydedilir ve düzenleme ekranına bildirim gider', async () => {
    const { prisma, notifications, service } = setup();
    await service.reject('r1', 'Fiyatlar eksik', 'mod');
    expect(prisma.dormRevision.update.mock.calls[0]?.[0].data).toMatchObject({
      status: 'REJECTED',
      rejectReason: 'Fiyatlar eksik',
    });
    expect(notifications.notify.mock.calls[0]?.[1]).toMatchObject({ route: '/dorms/edit/d1' });
  });

  it('tarife: Tip 1–6 her biri bir kez olmalı; sıraya dizilip yazılır', async () => {
    const { prisma, service } = setup();
    const dto = { period: '2026-2027', source: 'GSB', isOfficial: true };
    await expect(
      service.updateTariff(
        { ...dto, tiers: [1, 2, 3, 4, 5, 5].map((tier) => ({ tier, priceKurus: 1 })) },
        'admin',
      ),
    ).rejects.toMatchObject({ code: DormsErrorCode.KYK_TARIFF_INVALID });
    const saved = await service.updateTariff(
      { ...dto, tiers: [6, 5, 4, 3, 2, 1].map((tier) => ({ tier, priceKurus: tier * 100 })) },
      'admin',
    );
    expect(saved.tiers.map((t) => t.tier)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(prisma.kykTariff.upsert).toHaveBeenCalledOnce();
  });
});
