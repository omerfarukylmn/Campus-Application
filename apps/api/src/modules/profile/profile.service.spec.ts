import { Role } from '@kampus/shared';
import type { AuditService, UserLifecycleService } from '../../common/index.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { TokenService } from '../auth/token.service.js';
import { ProfileErrorCode } from './profile.errors.js';
import { ProfileService } from './profile.service.js';

const user = {
  id: 'u1',
  email: 'ayse.yilmaz@firat.edu.tr',
  fullName: 'Ayşe Yılmaz',
  createdAt: new Date('2026-09-01T09:00:00Z'),
  roles: [{ role: Role.STUDENT }],
  _count: { managedCommunities: 1, ownedBusinesses: 0, managedDorms: 0 },
  profile: {
    classYear: 'YEAR_3',
    interests: ['SOFTWARE'],
    avatarUrl: null,
    coverUrl: null,
    department: {
      id: 'd1',
      name: 'Bilgisayar Mühendisliği',
      faculty: 'Mühendislik Fakültesi',
      sortOrder: 0,
      isActive: true,
    },
  },
};

function setup() {
  const prisma = {
    user: { findFirst: vi.fn().mockResolvedValue(user), update: vi.fn().mockResolvedValue(user) },
    department: { findFirst: vi.fn().mockResolvedValue({ id: 'd2' }) },
  };
  const audit = { log: vi.fn() };
  const tokens = { revokeAll: vi.fn() };
  const lifecycle = { userDeleted: vi.fn() };
  const service = new ProfileService(
    prisma as unknown as PrismaService,
    audit as unknown as AuditService,
    tokens as unknown as TokenService,
    lifecycle as unknown as UserLifecycleService,
  );
  return { prisma, audit, tokens, lifecycle, service };
}

describe('ProfileService', () => {
  it('profili bölüm, ilgi alanları ve görevleriyle döndürür', async () => {
    const { service } = setup();
    expect(await service.me('u1')).toMatchObject({
      department: { name: 'Bilgisayar Mühendisliği' },
      classYear: 'YEAR_3',
      interests: ['SOFTWARE'],
      memberSince: '2026-09-01T09:00:00.000Z',
      duties: { communities: 1, businesses: 0, dorms: 0 },
    });
  });

  it('pasif veya olmayan bölümü kabul etmez', async () => {
    const { prisma, service } = setup();
    prisma.department.findFirst.mockResolvedValue(null);
    await expect(service.update('u1', { departmentId: 'd9' })).rejects.toMatchObject({
      code: ProfileErrorCode.DEPARTMENT_NOT_FOUND,
    });
  });

  it('hesap silinince kişisel bilgiler temizlenir, oturumlar kapanır, modüllere haber verilir', async () => {
    const { prisma, tokens, audit, lifecycle, service } = setup();
    await service.deleteAccount('u1');

    const data = prisma.user.update.mock.calls[0]![0].data;
    expect(data.deletedAt).toBeInstanceOf(Date);
    expect(data.email).not.toContain('ayse');
    expect(data.fullName).toBe('Silinmiş kullanıcı');
    expect(data.roles).toEqual({ deleteMany: {} });
    expect(tokens.revokeAll).toHaveBeenCalledWith('u1');
    expect(audit.log).toHaveBeenCalledWith(expect.objectContaining({ action: 'profile.delete' }));
    expect(lifecycle.userDeleted).toHaveBeenCalledWith('u1');
  });
});
