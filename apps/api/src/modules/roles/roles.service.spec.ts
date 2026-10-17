import { Role } from '@kampus/shared';
import { AppException, type AuditService } from '../../common/index.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { DutyNotifier } from './duty-notifier.service.js';
import { RolesErrorCode } from './roles.errors.js';
import { RolesService } from './roles.service.js';

function setup(current: Role[] = [Role.STUDENT]) {
  const prisma = {
    user: {
      findFirst: vi.fn().mockResolvedValue({ id: 'u1', roles: current.map((role) => ({ role })) }),
    },
    userRole: {
      findMany: vi.fn(),
      deleteMany: vi.fn().mockReturnValue('silme'),
      createMany: vi.fn().mockReturnValue('ekleme'),
    },
    $transaction: vi.fn().mockResolvedValue([]),
  };
  const audit = { log: vi.fn().mockResolvedValue(undefined) };
  const notifier = { rolesGranted: vi.fn().mockResolvedValue(undefined) };
  const service = new RolesService(
    prisma as unknown as PrismaService,
    audit as unknown as AuditService,
    notifier as unknown as DutyNotifier,
  );
  return { prisma, audit, notifier, service };
}

const codeOf = (promise: Promise<unknown>) =>
  promise.then(
    () => 'başarılı',
    (e: unknown) => (e instanceof AppException ? e.code : String(e)),
  );

describe('RolesService', () => {
  it('rolleri değiştirip önce/sonra bilgisini audit kaydına yazar, yeni rolü haber verir', async () => {
    const { prisma, audit, notifier, service } = setup();
    await service.setRoles('u1', [Role.STUDENT, Role.MODERATOR, Role.MODERATOR], 'admin');

    expect(prisma.userRole.deleteMany).toHaveBeenCalledWith({
      where: { userId: 'u1', role: { notIn: [Role.STUDENT, Role.MODERATOR] } },
    });
    expect(prisma.$transaction).toHaveBeenCalledWith(['silme', 'ekleme']);
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'roles.update',
        meta: { before: [Role.STUDENT], after: [Role.STUDENT, Role.MODERATOR] },
      }),
    );
    expect(notifier.rolesGranted).toHaveBeenCalledWith('u1', [Role.MODERATOR]);
  });

  it('boş liste, eski görev rolleri ve kendi admin yetkisini kaldırmayı reddeder', async () => {
    const { service } = setup([Role.ADMIN]);
    expect(await codeOf(service.setRoles('u1', [], 'admin'))).toBe(RolesErrorCode.ROLES_EMPTY);
    expect(await codeOf(service.setRoles('u1', ['COMMUNITY_MANAGER' as Role], 'admin'))).toBe(
      RolesErrorCode.ROLE_NOT_ASSIGNABLE,
    );
    expect(await codeOf(service.setRoles('u1', [Role.STUDENT], 'u1'))).toBe(
      RolesErrorCode.ROLE_SELF_DEMOTION,
    );
  });
});
