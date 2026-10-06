import { Role } from '@kampus/shared';
import { AppException, type AuditService } from '../../common/index.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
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
  const service = new RolesService(
    prisma as unknown as PrismaService,
    audit as unknown as AuditService,
  );
  return { prisma, audit, service };
}

const codeOf = (promise: Promise<unknown>) =>
  promise.then(
    () => 'başarılı',
    (e: unknown) => (e instanceof AppException ? e.code : String(e)),
  );

describe('RolesService', () => {
  it('rolleri değiştirip önce/sonra bilgisini audit kaydına yazar', async () => {
    const { prisma, audit, service } = setup();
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
  });

  it('boş liste, GUEST ve kendi admin yetkisini kaldırmayı reddeder', async () => {
    const { service } = setup([Role.ADMIN]);
    expect(await codeOf(service.setRoles('u1', [], 'admin'))).toBe(RolesErrorCode.ROLES_EMPTY);
    expect(await codeOf(service.setRoles('u1', [Role.GUEST], 'admin'))).toBe(
      RolesErrorCode.ROLE_NOT_ASSIGNABLE,
    );
    expect(await codeOf(service.setRoles('u1', [Role.STUDENT], 'u1'))).toBe(
      RolesErrorCode.ROLE_SELF_DEMOTION,
    );
  });

  it('grant zaten olan rolde bir şey yapmaz, revoke son rolde STUDENT bırakır', async () => {
    const { prisma, service } = setup([Role.COMMUNITY_MANAGER]);
    await service.grant('u1', Role.COMMUNITY_MANAGER, 'admin');
    expect(prisma.$transaction).not.toHaveBeenCalled();

    await service.revoke('u1', Role.COMMUNITY_MANAGER, 'admin');
    expect(prisma.userRole.createMany).toHaveBeenCalledWith({
      data: [{ userId: 'u1', role: Role.STUDENT }],
      skipDuplicates: true,
    });
  });
});
