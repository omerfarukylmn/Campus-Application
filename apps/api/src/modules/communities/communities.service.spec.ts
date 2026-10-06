import type { AuditService, AuthUser, UserLifecycleService } from '../../common/index.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { RolesService } from '../roles/roles.service.js';
import { CommunitiesErrorCode } from './communities.errors.js';
import { CommunitiesService } from './communities.service.js';

const community = {
  id: 'c1',
  name: 'IEEE Fırat',
  description: 'Teknik atölyeler ve geziler düzenliyoruz.',
  isActive: true,
  deletedAt: null,
};

function setup() {
  const prisma = {
    community: {
      findFirst: vi.fn().mockResolvedValue(community),
      findUniqueOrThrow: vi.fn().mockResolvedValue({
        ...community,
        category: 'TECHNOLOGY',
        foundedYear: null,
        logoUrl: null,
        instagram: null,
        contactEmail: null,
        createdAt: new Date(),
        _count: { followers: 0, events: 0 },
        managers: [],
      }),
      update: vi.fn(),
    },
    communityManager: {
      count: vi.fn().mockResolvedValue(0),
      findMany: vi.fn().mockResolvedValue([{ userId: 'old' }]),
      deleteMany: vi.fn(),
      createMany: vi.fn(),
    },
    communityFollower: { createMany: vi.fn(), count: vi.fn().mockResolvedValue(7) },
    event: { count: vi.fn().mockResolvedValue(0) },
    user: { findMany: vi.fn().mockResolvedValue([{ id: 'new' }]) },
    $transaction: vi.fn(),
  };
  const audit = { log: vi.fn() };
  const roles = { grant: vi.fn(), revoke: vi.fn() };
  const lifecycle = { onUserDeleted: vi.fn() };
  const service = new CommunitiesService(
    prisma as unknown as PrismaService,
    audit as unknown as AuditService,
    roles as unknown as RolesService,
    lifecycle as unknown as UserLifecycleService,
  );
  return { prisma, audit, roles, service };
}

const student: AuthUser = { id: 'u1', roles: ['STUDENT'] };

describe('CommunitiesService', () => {
  it('admin her topluluğu yönetir; diğerleri yalnızca yönetici kaydı varsa', async () => {
    const { prisma, service } = setup();
    expect(await service.canManage({ id: 'a', roles: ['ADMIN'] }, 'c1')).toBe(true);
    expect(await service.canManage(undefined, 'c1')).toBe(false);
    expect(await service.canManage(student, 'c1')).toBe(false);
    prisma.communityManager.count.mockResolvedValue(1);
    expect(await service.canManage(student, 'c1')).toBe(true);
  });

  it('yönetmediği topluluğu düzenleyemez', async () => {
    const { service } = setup();
    await expect(service.updateInfo('c1', { instagram: 'x' }, student)).rejects.toMatchObject({
      code: CommunitiesErrorCode.COMMUNITY_FORBIDDEN,
    });
  });

  it('takip edince güncel takipçi sayısını döndürür', async () => {
    const { prisma, service } = setup();
    expect(await service.follow('c1', 'u1')).toEqual({ following: true, followerCount: 7 });
    expect(prisma.communityFollower.createMany).toHaveBeenCalledWith({
      data: [{ communityId: 'c1', userId: 'u1' }],
      skipDuplicates: true,
    });
  });

  it('yönetici değişince yeni yöneticiye rol verilir, başka topluluk yönetmeyenden geri alınır', async () => {
    const { roles, audit, service } = setup();
    await service.setManagers('c1', ['new'], 'admin');
    expect(roles.grant).toHaveBeenCalledWith('new', 'COMMUNITY_MANAGER', 'admin');
    expect(roles.revoke).toHaveBeenCalledWith('old', 'COMMUNITY_MANAGER', 'admin');
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ meta: { added: ['new'], removed: ['old'] } }),
    );
  });

  it('başka topluluğu da yöneten kişinin rolü kalır', async () => {
    const { prisma, roles, service } = setup();
    prisma.communityManager.count.mockResolvedValue(1);
    await service.setManagers('c1', ['new'], 'admin');
    expect(roles.revoke).not.toHaveBeenCalled();
  });

  it('yaklaşan etkinliği olan topluluk silinemez', async () => {
    const { prisma, service } = setup();
    prisma.event.count.mockResolvedValue(2);
    await expect(service.remove('c1', 'admin')).rejects.toMatchObject({
      code: CommunitiesErrorCode.COMMUNITY_HAS_UPCOMING_EVENTS,
    });
  });
});
