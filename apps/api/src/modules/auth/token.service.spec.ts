import type { ConfigService } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';
import { Role } from '@kampus/shared';
import { AppException } from '../../common/index.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { AuthErrorCode } from './auth.errors.js';
import { TokenService } from './token.service.js';
import { sha256 } from './tokens.js';

function setup() {
  const prisma = {
    refreshToken: {
      findUnique: vi.fn().mockResolvedValue(null),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      create: vi.fn().mockResolvedValue({}),
    },
  };
  const jwt = { signAsync: vi.fn().mockResolvedValue('erisim') };
  const config = { get: () => 30 };
  const service = new TokenService(
    prisma as unknown as PrismaService,
    jwt as unknown as JwtService,
    config as unknown as ConfigService,
  );
  return { prisma, jwt, service };
}

const stored = (overrides: Record<string, unknown> = {}) => ({
  id: 't1',
  familyId: 'f1',
  revokedAt: null,
  expiresAt: new Date(Date.now() + 60_000),
  userAgent: null,
  user: { id: 'u1', deletedAt: null, suspendedAt: null, roles: [{ role: Role.MODERATOR }] },
  ...overrides,
});

describe('TokenService', () => {
  it('yeni oturumda ham anahtarı değil özetini saklar', async () => {
    const { prisma, service } = setup();
    const pair = await service.issue({ id: 'u1', roles: [Role.STUDENT] });

    const data = prisma.refreshToken.create.mock.calls[0]![0].data;
    expect(data.tokenHash).toBe(sha256(pair.refreshToken));
    expect(data.tokenHash).not.toBe(pair.refreshToken);
  });

  it('yenilemede eskisini iptal eder, aynı ailede yenisini verir ve rolleri yeniden okur', async () => {
    const { prisma, jwt, service } = setup();
    prisma.refreshToken.findUnique.mockResolvedValue(stored());

    await service.rotate('eski-anahtar');
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { id: 't1', revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(prisma.refreshToken.create.mock.calls[0]![0].data.familyId).toBe('f1');
    expect(jwt.signAsync).toHaveBeenCalledWith({ sub: 'u1', roles: [Role.MODERATOR] });
  });

  it('iptal edilmiş anahtar tekrar gelirse bütün aileyi kapatır', async () => {
    const { prisma, service } = setup();
    prisma.refreshToken.findUnique.mockResolvedValue(stored({ revokedAt: new Date() }));

    const error = (await service.rotate('calinmis').catch((e: unknown) => e)) as AppException;
    expect(error.code).toBe(AuthErrorCode.REFRESH_TOKEN_INVALID);
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { familyId: 'f1', revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(prisma.refreshToken.create).not.toHaveBeenCalled();
  });

  it('askıya alınmış kullanıcının oturumu yenilenmez', async () => {
    const { prisma, service } = setup();
    prisma.refreshToken.findUnique.mockResolvedValue(
      stored({ user: { id: 'u1', deletedAt: null, suspendedAt: new Date(), roles: [] } }),
    );
    await expect(service.rotate('anahtar')).rejects.toBeInstanceOf(AppException);
  });
});
