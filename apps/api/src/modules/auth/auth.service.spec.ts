import { Role } from '@kampus/shared';
import { AppException } from '../../common/index.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { AuthErrorCode } from './auth.errors.js';
import { AuthService } from './auth.service.js';
import type { EmailCodeService } from './email-code.service.js';
import { hashPassword } from './password.js';
import type { TokenService } from './token.service.js';

const tokens = { accessToken: 'erisim', refreshToken: 'yenileme' };

async function makeUser(overrides: Record<string, unknown> = {}) {
  return {
    id: 'u1',
    email: 'ayse.yilmaz@firat.edu.tr',
    fullName: 'Ayşe Yılmaz',
    passwordHash: await hashPassword('kampus2026'),
    isEmailVerified: true,
    failedLoginCount: 0,
    lockedUntil: null,
    suspendedAt: null,
    deletedAt: null,
    roles: [{ role: Role.STUDENT }],
    ...overrides,
  };
}

function setup() {
  const prisma = {
    user: {
      findUnique: vi.fn().mockResolvedValue(null),
      findUniqueOrThrow: vi.fn(),
      create: vi.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'u1', ...data })),
      update: vi.fn(),
    },
    department: { findFirst: vi.fn().mockResolvedValue({ id: 'd1' }) },
    emailCode: { findUnique: vi.fn().mockResolvedValue(null), update: vi.fn() },
  };
  const tokenService = {
    issue: vi.fn().mockResolvedValue(tokens),
    rotate: vi.fn().mockResolvedValue(tokens),
    revoke: vi.fn(),
    revokeAll: vi.fn().mockResolvedValue(undefined),
  };
  const codes = {
    issue: vi.fn().mockResolvedValue(new Date('2026-10-05T10:01:00Z')),
    consume: vi.fn().mockResolvedValue({ id: 'c1' }),
  };
  const service = new AuthService(
    prisma as unknown as PrismaService,
    tokenService as unknown as TokenService,
    codes as unknown as EmailCodeService,
  );
  return { prisma, tokenService, codes, service };
}

const registerDto = {
  fullName: 'Ayşe Yılmaz',
  email: ' Ayse.Yilmaz@FIRAT.edu.tr ',
  password: 'kampus2026',
  kvkkAccepted: true,
};

const codeOf = (promise: Promise<unknown>) =>
  promise.then(
    () => 'başarılı',
    (e: unknown) => (e instanceof AppException ? e.code : String(e)),
  );

describe('AuthService.register', () => {
  it('numaralı adresle öğrenci hesabı açar, STUDENT rolü verir ve kod gönderir', async () => {
    const { prisma, codes, service } = setup();
    const result = await service.register({
      ...registerDto,
      email: ' 220260007@FIRAT.edu.tr ',
      classYear: 'YEAR_3',
    });

    expect(result.email).toBe('220260007@firat.edu.tr');
    const data = prisma.user.create.mock.calls[0]![0].data;
    expect(data).toMatchObject({
      email: '220260007@firat.edu.tr',
      roles: { create: { role: Role.STUDENT } },
      profile: { create: { departmentId: null, classYear: 'YEAR_3' } },
    });
    expect(data.passwordHash).not.toContain('kampus2026');
    expect(codes.issue).toHaveBeenCalledWith(expect.anything(), 'VERIFY_EMAIL', {
      reuseRecent: true,
    });
  });

  it('isimli adresle (ad.soyad@) personel hesabı açar; sınıf tutulmaz', async () => {
    const { prisma, service } = setup();
    const result = await service.register({ ...registerDto, classYear: 'YEAR_3' });

    expect(result.email).toBe('ayse.yilmaz@firat.edu.tr');
    expect(prisma.user.create.mock.calls[0]![0].data).toMatchObject({
      roles: { create: { role: Role.STAFF } },
      profile: { create: { departmentId: null, classYear: null } },
    });
  });

  it('üniversite dışı e-postayı, zayıf şifreyi ve KVKK onaysız kaydı reddeder', async () => {
    const { service } = setup();
    expect(await codeOf(service.register({ ...registerDto, email: 'ayse@gmail.com' }))).toBe(
      AuthErrorCode.EMAIL_NOT_UNIVERSITY,
    );
    expect(await codeOf(service.register({ ...registerDto, password: 'kisa' }))).toBe(
      AuthErrorCode.PASSWORD_WEAK,
    );
    expect(await codeOf(service.register({ ...registerDto, kvkkAccepted: false }))).toBe(
      AuthErrorCode.KVKK_REQUIRED,
    );
  });

  it('doğrulanmış hesabın e-postasıyla kayıt 409 verir', async () => {
    const { prisma, service } = setup();
    prisma.user.findUnique.mockResolvedValue(await makeUser());
    expect(await codeOf(service.register(registerDto))).toBe(AuthErrorCode.EMAIL_TAKEN);
  });

  it('doğrulanmamış hesap varsa yeni kayıt bilgileri onun üzerine yazılır', async () => {
    const { prisma, service } = setup();
    prisma.user.findUnique.mockResolvedValue(await makeUser({ isEmailVerified: false }));
    prisma.user.update.mockResolvedValue(await makeUser({ isEmailVerified: false }));

    await service.register(registerDto);
    expect(prisma.user.create).not.toHaveBeenCalled();
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'u1' } }),
    );
  });
});

describe('AuthService.login', () => {
  it('doğru şifreyle oturum açar ve hatalı giriş sayacını sıfırlar', async () => {
    const { prisma, service } = setup();
    const user = await makeUser({ failedLoginCount: 2 });
    prisma.user.findUnique.mockResolvedValue(user);
    prisma.user.update.mockResolvedValue(user);

    const session = await service.login({ email: user.email, password: 'kampus2026' });
    expect(session).toMatchObject({ ...tokens, user: { id: 'u1', roles: [Role.STUDENT] } });
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ failedLoginCount: 0 }) }),
    );
  });

  it('yanlış şifrede kalan deneme hakkını söyler', async () => {
    const { prisma, service } = setup();
    prisma.user.findUnique.mockResolvedValue(await makeUser());
    prisma.user.update.mockResolvedValue({ failedLoginCount: 3 });

    const error = (await service
      .login({ email: 'ayse.yilmaz@firat.edu.tr', password: 'yanlis123' })
      .catch((e: unknown) => e)) as AppException;
    expect(error.code).toBe(AuthErrorCode.INVALID_CREDENTIALS);
    expect(error.message).toContain('2 deneme hakkın kaldı');
    expect(error.details).toEqual([{ remainingAttempts: 2 }]);
  });

  it('5. hatalı denemede hesabı 15 dakika kilitler', async () => {
    const { prisma, service } = setup();
    prisma.user.findUnique.mockResolvedValue(await makeUser());
    prisma.user.update.mockResolvedValueOnce({ failedLoginCount: 5 }).mockResolvedValue({});

    expect(
      await codeOf(service.login({ email: 'ayse.yilmaz@firat.edu.tr', password: 'yanlis123' })),
    ).toBe(AuthErrorCode.ACCOUNT_LOCKED);
    expect(prisma.user.update).toHaveBeenLastCalledWith(
      expect.objectContaining({ data: { failedLoginCount: 0, lockedUntil: expect.any(Date) } }),
    );
  });

  it('kilitli hesapta şifreye bakmadan 429 verir', async () => {
    const { prisma, service } = setup();
    prisma.user.findUnique.mockResolvedValue(
      await makeUser({ lockedUntil: new Date(Date.now() + 60_000) }),
    );
    expect(
      await codeOf(service.login({ email: 'ayse.yilmaz@firat.edu.tr', password: 'kampus2026' })),
    ).toBe(AuthErrorCode.ACCOUNT_LOCKED);
  });

  it('kayıtlı olmayan e-postada hesap var mı belli etmez', async () => {
    const { service } = setup();
    const error = (await service
      .login({ email: 'yok@firat.edu.tr', password: 'kampus2026' })
      .catch((e: unknown) => e)) as AppException;
    expect(error.code).toBe(AuthErrorCode.INVALID_CREDENTIALS);
    expect(error.details).toEqual([]);
  });

  it('e-postası doğrulanmamış kullanıcıya yeni kod gönderip 403 verir', async () => {
    const { prisma, codes, service } = setup();
    prisma.user.findUnique.mockResolvedValue(await makeUser({ isEmailVerified: false }));

    expect(
      await codeOf(service.login({ email: 'ayse.yilmaz@firat.edu.tr', password: 'kampus2026' })),
    ).toBe(AuthErrorCode.EMAIL_NOT_VERIFIED);
    expect(codes.issue).toHaveBeenCalled();
  });

  it('askıdaki hesap giriş yapamaz', async () => {
    const { prisma, service } = setup();
    prisma.user.findUnique.mockResolvedValue(await makeUser({ suspendedAt: new Date() }));
    expect(
      await codeOf(service.login({ email: 'ayse.yilmaz@firat.edu.tr', password: 'kampus2026' })),
    ).toBe(AuthErrorCode.ACCOUNT_SUSPENDED);
  });
});

describe('AuthService şifre işlemleri', () => {
  it('doğru kodla e-postayı doğrular ve oturum açar', async () => {
    const { prisma, codes, service } = setup();
    const user = await makeUser({ isEmailVerified: false });
    prisma.user.findUnique.mockResolvedValue(user);
    prisma.user.update.mockResolvedValue({ ...user, isEmailVerified: true });

    const session = await service.verifyEmail({ email: user.email, code: '123456' });
    expect(codes.consume).toHaveBeenCalledWith('u1', 'VERIFY_EMAIL', '123456');
    expect(session.accessToken).toBe('erisim');
  });

  it('geçersiz sıfırlama anahtarını reddeder', async () => {
    const { service } = setup();
    expect(
      await codeOf(
        service.resetPassword({ resetToken: 'x'.repeat(43), newPassword: 'yeniSifre1' }),
      ),
    ).toBe(AuthErrorCode.RESET_TOKEN_INVALID);
  });

  it('şifre sıfırlanınca bütün oturumlar kapanır ve anahtar tek kullanımlıktır', async () => {
    const { prisma, tokenService, service } = setup();
    prisma.emailCode.findUnique.mockResolvedValue({
      id: 'c1',
      userId: 'u1',
      purpose: 'RESET_PASSWORD',
      expiresAt: new Date(Date.now() + 60_000),
    });

    await service.resetPassword({ resetToken: 'x'.repeat(43), newPassword: 'yeniSifre1' });
    expect(prisma.emailCode.update).toHaveBeenCalledWith({
      where: { id: 'c1' },
      data: { resetTokenHash: null },
    });
    expect(tokenService.revokeAll).toHaveBeenCalledWith('u1');
  });

  it('mevcut şifre yanlışsa değiştirmez', async () => {
    const { prisma, service } = setup();
    prisma.user.findUniqueOrThrow.mockResolvedValue(await makeUser());
    expect(
      await codeOf(
        service.changePassword('u1', { currentPassword: 'yanlis1', newPassword: 'yeniSifre1' }),
      ),
    ).toBe(AuthErrorCode.PASSWORD_INCORRECT);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
});
