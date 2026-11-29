import { Role } from '@kampus/shared';
import { AppException, type AuditService, PaginationQueryDto } from '../../common/index.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { TokenService } from '../auth/token.service.js';
import type { RolesService } from '../roles/roles.service.js';
import { ListUsersQueryDto } from './dto/list-users-query.dto.js';
import { UsersErrorCode } from './users.errors.js';
import { UsersService } from './users.service.js';

const record = {
  id: 'u1',
  email: 'ayse.yilmaz@firat.edu.tr',
  fullName: 'Ayşe Yılmaz',
  isEmailVerified: true,
  suspendedAt: null,
  suspendReason: null,
  lastLoginAt: null,
  createdAt: new Date('2026-10-01T09:00:00Z'),
  roles: [{ role: Role.STUDENT }],
  managedCommunities: [{ community: { name: 'IEEE Fırat' } }],
  ownedBusinesses: [],
  managedDorms: [],
  profile: { classYear: 'YEAR_3', department: { name: 'Bilgisayar Mühendisliği' } },
};

function setup() {
  const prisma = {
    user: {
      findMany: vi.fn().mockResolvedValue([record]),
      count: vi.fn().mockResolvedValue(1),
      findFirst: vi.fn().mockResolvedValue(record),
      update: vi.fn().mockResolvedValue(record),
    },
    auditLog: { findMany: vi.fn().mockResolvedValue([]), count: vi.fn().mockResolvedValue(0) },
  };
  const audit = { log: vi.fn() };
  const roles = { setRoles: vi.fn() };
  const tokens = { revokeAll: vi.fn() };
  const service = new UsersService(
    prisma as unknown as PrismaService,
    audit as unknown as AuditService,
    roles as unknown as RolesService,
    tokens as unknown as TokenService,
  );
  return { prisma, audit, roles, tokens, service };
}

describe('UsersService', () => {
  it('ad/e-posta araması ve rol filtresiyle sayfalı liste döndürür', async () => {
    const { prisma, service } = setup();
    const query = Object.assign(new ListUsersQueryDto(), { search: 'Ayşe', role: Role.STUDENT });
    const result = await service.findAll(query);

    const where = prisma.user.findMany.mock.calls[0]![0].where;
    expect(where.OR).toHaveLength(2);
    expect(where.roles).toEqual({ some: { role: Role.STUDENT } });
    expect(result.items[0]).toMatchObject({
      departmentName: 'Bilgisayar Mühendisliği',
      roles: [Role.STUDENT],
      duties: ['IEEE Fırat · topluluk yöneticisi'],
    });
  });

  it('askıya alınca oturumları kapatır ve gerekçeyi audit kaydına yazar', async () => {
    const { tokens, audit, service } = setup();
    await service.suspend('u1', 'Kural ihlali', 'admin');

    expect(tokens.revokeAll).toHaveBeenCalledWith('u1');
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'users.suspend', meta: { reason: 'Kural ihlali' } }),
    );
  });

  it('kendi hesabını askıya alamaz, olmayan kullanıcıda 404 verir', async () => {
    const { prisma, service } = setup();
    await expect(service.suspend('admin', 'Deneme gerekçe', 'admin')).rejects.toMatchObject({
      code: UsersErrorCode.USER_SELF_SUSPEND,
    });
    prisma.user.findFirst.mockResolvedValue(null);
    const error = await service.findOne('yok').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppException);
    expect((error as AppException).getStatus()).toBe(404);
  });

  it('işlem kayıtlarını eylem önekiyle filtreler', async () => {
    const { prisma, service } = setup();
    await service.auditLogs(Object.assign(new PaginationQueryDto(), { action: 'events.' }));
    expect(prisma.auditLog.findMany.mock.calls[0]![0].where.action).toEqual({
      startsWith: 'events.',
    });
  });
});
