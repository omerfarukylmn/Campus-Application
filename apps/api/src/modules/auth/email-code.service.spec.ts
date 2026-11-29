import type { ConfigService } from '@nestjs/config';
import { AppException, type MailService } from '../../common/index.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { AuthErrorCode } from './auth.errors.js';
import { EmailCodeService } from './email-code.service.js';

const owner = { id: 'u1', email: 'ayse.yilmaz@firat.edu.tr', fullName: 'Ayşe Yılmaz' };

function setup() {
  const rows: Record<string, unknown>[] = [];
  const prisma = {
    emailCode: {
      findFirst: vi.fn().mockResolvedValue(null),
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      create: vi.fn().mockImplementation(({ data }) => {
        rows.push({ id: 'c1', attempts: 0, consumedAt: null, createdAt: new Date(), ...data });
        return Promise.resolve(rows.at(-1));
      }),
      update: vi
        .fn()
        .mockImplementation(({ data }) => Promise.resolve({ ...rows.at(-1), ...data })),
    },
  };
  const mail = { send: vi.fn().mockResolvedValue(undefined) };
  const config = { getOrThrow: () => 'test-secret-en-az-32-karakter-uzunlugunda' };
  const service = new EmailCodeService(
    prisma as unknown as PrismaService,
    mail as unknown as MailService,
    config as unknown as ConfigService,
  );
  return { prisma, mail, service, rows };
}

/** Gönderilen e-postanın metninden 6 haneli kodu okur */
const sentCode = (mail: { send: ReturnType<typeof vi.fn> }): string =>
  /\n(\d{6})\n/.exec((mail.send.mock.calls[0]![0] as { text: string }).text)![1]!;

describe('EmailCodeService', () => {
  it('kod üretip e-postayla gönderir ve 60 sn sonrasını döndürür', async () => {
    const { mail, service } = setup();
    const before = Date.now();
    const resendAt = await service.issue(owner, 'VERIFY_EMAIL');

    expect(mail.send).toHaveBeenCalledWith(expect.objectContaining({ to: owner.email }));
    expect(sentCode(mail)).toMatch(/^\d{6}$/);
    expect(resendAt.getTime() - before).toBeGreaterThanOrEqual(59_000);
  });

  it('60 saniye dolmadan yeni kod istenirse 429 verir', async () => {
    const { prisma, service } = setup();
    prisma.emailCode.findFirst.mockResolvedValue({ createdAt: new Date(), consumedAt: null });

    const error = await service.issue(owner, 'VERIFY_EMAIL').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppException);
    expect((error as AppException).code).toBe(AuthErrorCode.CODE_RESEND_TOO_SOON);
    expect((error as AppException).getStatus()).toBe(429);
  });

  it('reuseRecent ile bekleme süresindeyse yeni kod göndermez', async () => {
    const { prisma, mail, service } = setup();
    prisma.emailCode.findFirst.mockResolvedValue({ createdAt: new Date(), consumedAt: null });

    await service.issue(owner, 'VERIFY_EMAIL', { reuseRecent: true });
    expect(mail.send).not.toHaveBeenCalled();
  });

  it('doğru kodu kabul edip kullanılmış işaretler', async () => {
    const { prisma, mail, service, rows } = setup();
    await service.issue(owner, 'VERIFY_EMAIL');
    prisma.emailCode.findFirst.mockResolvedValue(rows[0]);

    await service.consume(owner.id, 'VERIFY_EMAIL', sentCode(mail));
    expect(prisma.emailCode.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { consumedAt: expect.any(Date) } }),
    );
  });

  it('yanlış kodda kalan deneme hakkını söyler', async () => {
    const { prisma, mail, service, rows } = setup();
    await service.issue(owner, 'VERIFY_EMAIL');
    prisma.emailCode.findFirst.mockResolvedValue(rows[0]);
    const wrong = sentCode(mail) === '000000' ? '111111' : '000000';

    const error = (await service
      .consume(owner.id, 'VERIFY_EMAIL', wrong)
      .catch((e: unknown) => e)) as AppException;
    expect(error.code).toBe(AuthErrorCode.CODE_INVALID);
    expect(error.details).toEqual([{ remainingAttempts: 4 }]);
  });

  it('süresi dolmuş kodu reddeder', async () => {
    const { prisma, service } = setup();
    prisma.emailCode.findFirst.mockResolvedValue({
      id: 'c1',
      attempts: 0,
      codeHash: 'x',
      expiresAt: new Date(Date.now() - 1000),
    });

    const error = (await service
      .consume(owner.id, 'VERIFY_EMAIL', '123456')
      .catch((e: unknown) => e)) as AppException;
    expect(error.code).toBe(AuthErrorCode.CODE_EXPIRED);
  });
});
