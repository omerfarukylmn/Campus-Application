import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomInt } from 'node:crypto';
import { AUTH_RULES } from '@kampus/shared';
import { AppException, MailService } from '../../common/index.js';
import type { EmailCode } from '../../generated/prisma/client.js';
import type { EmailCodePurpose } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuthErrorCode } from './auth.errors.js';
import { codeMail } from './auth.mails.js';
import { hmac, safeEqual } from './tokens.js';

interface CodeOwner {
  id: string;
  email: string;
  fullName: string;
}

const MINUTE_MS = 60_000;

/** 6 haneli e-posta kodlarını üretir, gönderir ve doğrular. Sahibi: Üye 2 */
@Injectable()
export class EmailCodeService {
  private readonly secret: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    config: ConfigService,
  ) {
    this.secret = config.getOrThrow<string>('JWT_ACCESS_SECRET');
  }

  /**
   * Yeni kod üretip e-postayla gönderir; önceki kullanılmamış kodlar geçersiz olur.
   * Son koddan bu yana 60 saniye geçmediyse CODE_RESEND_TOO_SOON (429) fırlatır;
   * reuseRecent verilirse fırlatmak yerine önceki kodun bekleme süresini döndürür.
   * @returns yeni kodun istenebileceği an
   */
  async issue(
    owner: CodeOwner,
    purpose: EmailCodePurpose,
    options: { reuseRecent?: boolean } = {},
  ): Promise<Date> {
    const now = Date.now();
    const last = await this.prisma.emailCode.findFirst({
      where: { userId: owner.id, purpose },
      orderBy: { createdAt: 'desc' },
    });
    const cooldownEnds = last
      ? last.createdAt.getTime() + AUTH_RULES.CODE_RESEND_SECONDS * 1000
      : 0;
    if (cooldownEnds > now) {
      if (options.reuseRecent && last && !last.consumedAt) return new Date(cooldownEnds);
      throw new AppException(
        AuthErrorCode.CODE_RESEND_TOO_SOON,
        'Yeni kod istemek için biraz bekle.',
        HttpStatus.TOO_MANY_REQUESTS,
        [{ retryAfterSeconds: Math.ceil((cooldownEnds - now) / 1000) }],
      );
    }

    await this.prisma.emailCode.updateMany({
      where: { userId: owner.id, purpose, consumedAt: null },
      data: { consumedAt: new Date(now) },
    });
    const code = randomInt(0, 10 ** AUTH_RULES.CODE_LENGTH)
      .toString()
      .padStart(AUTH_RULES.CODE_LENGTH, '0');
    await this.prisma.emailCode.create({
      data: {
        userId: owner.id,
        purpose,
        codeHash: this.hash(owner.id, purpose, code),
        expiresAt: new Date(now + AUTH_RULES.CODE_TTL_MINUTES * MINUTE_MS),
      },
    });
    await this.mail.send(codeMail(purpose, owner.email, owner.fullName, code));
    return new Date(now + AUTH_RULES.CODE_RESEND_SECONDS * 1000);
  }

  /**
   * Son gönderilen kodu doğrular ve kullanılmış işaretler. Hatalı denemeler sayılır;
   * 5. hatada kod tamamen geçersiz olur.
   */
  async consume(userId: string, purpose: EmailCodePurpose, code: string): Promise<EmailCode> {
    const latest = await this.prisma.emailCode.findFirst({
      where: { userId, purpose, consumedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (!latest || latest.expiresAt.getTime() <= Date.now()) throw codeExpired();
    if (latest.attempts >= AUTH_RULES.CODE_MAX_ATTEMPTS) {
      throw new AppException(
        AuthErrorCode.CODE_TOO_MANY_ATTEMPTS,
        'Çok fazla hatalı deneme yaptın. Yeni kod iste.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    if (!safeEqual(this.hash(userId, purpose, code), latest.codeHash)) {
      const attempts = latest.attempts + 1;
      const remaining = AUTH_RULES.CODE_MAX_ATTEMPTS - attempts;
      await this.prisma.emailCode.update({
        where: { id: latest.id },
        data: remaining <= 0 ? { attempts, consumedAt: new Date() } : { attempts },
      });
      throw new AppException(
        AuthErrorCode.CODE_INVALID,
        remaining > 0
          ? `Kod hatalı. ${remaining} deneme hakkın kaldı.`
          : 'Kod hatalı. Yeni kod iste.',
        HttpStatus.BAD_REQUEST,
        [{ remainingAttempts: Math.max(remaining, 0) }],
      );
    }

    return this.prisma.emailCode.update({
      where: { id: latest.id },
      data: { consumedAt: new Date() },
    });
  }

  private hash(userId: string, purpose: EmailCodePurpose, code: string): string {
    return hmac(this.secret, `${userId}:${purpose}:${code}`);
  }
}

export function codeExpired(): AppException {
  return new AppException(
    AuthErrorCode.CODE_EXPIRED,
    'Kodun süresi dolmuş veya geçersiz. Yeni kod iste.',
    HttpStatus.BAD_REQUEST,
  );
}
