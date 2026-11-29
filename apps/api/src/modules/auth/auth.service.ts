import { HttpStatus, Injectable } from '@nestjs/common';
import {
  AUTH_RULES,
  isUniversityEmail,
  isValidPassword,
  normalizeEmail,
  registrationRoleOf,
  Role,
  UNIVERSITY_EMAIL_DOMAIN,
} from '@kampus/shared';
import { AppException } from '../../common/index.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { EmailCodePurpose } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuthErrorCode } from './auth.errors.js';
import type { EmailDto } from './dto/email.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { ChangePasswordDto, ResetPasswordDto } from './dto/reset-password.dto.js';
import type { CodeSentDto, ResetTokenDto, SessionDto, TokensDto } from './dto/session.dto.js';
import type { VerifyCodeDto } from './dto/verify-code.dto.js';
import { codeExpired, EmailCodeService } from './email-code.service.js';
import { burnPasswordCheck, hashPassword, verifyPassword } from './password.js';
import { TokenService } from './token.service.js';
import { randomToken, sha256 } from './tokens.js';

const MINUTE_MS = 60_000;
const userWithRoles = { roles: true } satisfies Prisma.UserInclude;
type UserWithRoles = Prisma.UserGetPayload<{ include: typeof userWithRoles }>;

/**
 * Kayıt, e-posta doğrulama, giriş, oturum yenileme ve şifre işlemleri. Sahibi: Üye 2
 * Hesabın var olup olmadığı, yalnızca şifre doğruysa belli olur (hesap tahmini zorlaşsın diye).
 */
@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
    private readonly codes: EmailCodeService,
  ) {}

  /**
   * Yeni hesap açar ve doğrulama kodu gönderir. Aynı adresle doğrulanmamış bir hesap varsa
   * bilgileri güncellenir (yanlış yazılan şifre yüzünden kimse dışarıda kalmasın).
   */
  async register(dto: RegisterDto): Promise<CodeSentDto> {
    const email = normalizeEmail(dto.email);
    assertUniversityEmail(email);
    assertStrongPassword(dto.password);
    if (!dto.kvkkAccepted) {
      throw new AppException(
        AuthErrorCode.KVKK_REQUIRED,
        'Devam etmek için KVKK aydınlatma metnini onaylamalısın.',
      );
    }
    if (dto.departmentId) await this.assertDepartment(dto.departmentId);

    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing?.isEmailVerified) {
      throw new AppException(
        AuthErrorCode.EMAIL_TAKEN,
        'Bu e-postayla zaten bir hesap var. Giriş yapmayı dene.',
        HttpStatus.CONFLICT,
      );
    }

    // Numaralı adres öğrenci, isimli adres (ad.soyad@) personel olur; personelde sınıf tutulmaz
    const role = registrationRoleOf(email);
    const passwordHash = await hashPassword(dto.password);
    const profile = {
      departmentId: dto.departmentId ?? null,
      classYear: role === Role.STUDENT ? (dto.classYear ?? null) : null,
    };
    const data = { fullName: dto.fullName, passwordHash, kvkkAcceptedAt: new Date() };

    // Profil satırı kullanıcıyla aynı işlemde açılır (profile modülü, aynı sahip: Üye 2)
    const user = existing
      ? await this.prisma.user.update({
          where: { id: existing.id },
          data: { ...data, profile: { upsert: { create: profile, update: profile } } },
        })
      : await this.prisma.user.create({
          data: {
            ...data,
            email,
            roles: { create: { role } },
            profile: { create: profile },
          },
        });

    const resendAvailableAt = await this.codes.issue(user, EmailCodePurpose.VERIFY_EMAIL, {
      reuseRecent: true,
    });
    return { email, resendAvailableAt: resendAvailableAt.toISOString() };
  }

  /** Doğrulama kodunu yeniden gönderir. Adres kayıtlı değilse de aynı yanıt döner. */
  async resendVerification(dto: EmailDto): Promise<CodeSentDto> {
    const email = normalizeEmail(dto.email);
    const user = await this.prisma.user.findUnique({ where: { email } });
    const resendAvailableAt =
      user && !user.isEmailVerified && !user.deletedAt
        ? await this.codes.issue(user, EmailCodePurpose.VERIFY_EMAIL)
        : cooldownFromNow();
    return { email, resendAvailableAt: resendAvailableAt.toISOString() };
  }

  /** Kodu doğrular, hesabı etkinleştirir ve oturum açar */
  async verifyEmail(dto: VerifyCodeDto, userAgent?: string): Promise<SessionDto> {
    const email = normalizeEmail(dto.email);
    const user = await this.prisma.user.findUnique({ where: { email }, include: userWithRoles });
    if (!user || user.deletedAt || user.isEmailVerified) throw codeExpired();

    await this.codes.consume(user.id, EmailCodePurpose.VERIFY_EMAIL, dto.code);
    const verified = await this.prisma.user.update({
      where: { id: user.id },
      data: { isEmailVerified: true, lastLoginAt: new Date() },
      include: userWithRoles,
    });
    return this.session(verified, userAgent);
  }

  async login(dto: LoginDto, userAgent?: string): Promise<SessionDto> {
    const email = normalizeEmail(dto.email);
    const user = await this.prisma.user.findUnique({ where: { email }, include: userWithRoles });
    if (!user || user.deletedAt) {
      await burnPasswordCheck(dto.password);
      throw invalidCredentials();
    }

    const now = Date.now();
    if (user.lockedUntil && user.lockedUntil.getTime() > now) {
      throw accountLocked(user.lockedUntil.getTime() - now);
    }

    if (!(await verifyPassword(dto.password, user.passwordHash))) {
      const { failedLoginCount } = await this.prisma.user.update({
        where: { id: user.id },
        data: { failedLoginCount: { increment: 1 } },
      });
      if (failedLoginCount >= AUTH_RULES.LOGIN_MAX_FAILED) {
        const lockMs = AUTH_RULES.LOGIN_LOCK_MINUTES * MINUTE_MS;
        await this.prisma.user.update({
          where: { id: user.id },
          data: { failedLoginCount: 0, lockedUntil: new Date(now + lockMs) },
        });
        throw accountLocked(lockMs);
      }
      throw invalidCredentials(AUTH_RULES.LOGIN_MAX_FAILED - failedLoginCount);
    }

    if (user.suspendedAt) {
      throw new AppException(
        AuthErrorCode.ACCOUNT_SUSPENDED,
        'Hesabın askıya alındı. Ayrıntı için öğrenci işleriyle iletişime geç.',
        HttpStatus.FORBIDDEN,
      );
    }

    if (!user.isEmailVerified) {
      const resendAvailableAt = await this.codes.issue(user, EmailCodePurpose.VERIFY_EMAIL, {
        reuseRecent: true,
      });
      throw new AppException(
        AuthErrorCode.EMAIL_NOT_VERIFIED,
        'Önce e-posta adresini doğrulaman gerekiyor. Sana yeni bir kod gönderdik.',
        HttpStatus.FORBIDDEN,
        [{ email, resendAvailableAt: resendAvailableAt.toISOString() }],
      );
    }

    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date(now) },
      include: userWithRoles,
    });
    return this.session(updated, userAgent);
  }

  refresh(refreshToken: string, userAgent?: string): Promise<TokensDto> {
    return this.tokens.rotate(refreshToken, userAgent);
  }

  logout(refreshToken: string): Promise<void> {
    return this.tokens.revoke(refreshToken);
  }

  /** Şifre sıfırlama kodu gönderir. Adres kayıtlı değilse de aynı yanıt döner. */
  async forgotPassword(dto: EmailDto): Promise<CodeSentDto> {
    const email = normalizeEmail(dto.email);
    const user = await this.prisma.user.findUnique({ where: { email } });
    const resendAvailableAt =
      user && !user.deletedAt && !user.suspendedAt
        ? await this.codes.issue(user, EmailCodePurpose.RESET_PASSWORD)
        : cooldownFromNow();
    return { email, resendAvailableAt: resendAvailableAt.toISOString() };
  }

  /** Sıfırlama kodunu doğrular; yeni şifre ekranı için 10 dakikalık tek kullanımlık anahtar verir */
  async verifyResetCode(dto: VerifyCodeDto): Promise<ResetTokenDto> {
    const email = normalizeEmail(dto.email);
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || user.deletedAt || user.suspendedAt) throw codeExpired();

    const code = await this.codes.consume(user.id, EmailCodePurpose.RESET_PASSWORD, dto.code);
    const resetToken = randomToken();
    await this.prisma.emailCode.update({
      where: { id: code.id },
      data: {
        resetTokenHash: sha256(resetToken),
        expiresAt: new Date(Date.now() + AUTH_RULES.CODE_TTL_MINUTES * MINUTE_MS),
      },
    });
    return { resetToken };
  }

  /** Yeni şifreyi kaydeder ve bütün cihazlardaki oturumları kapatır */
  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    assertStrongPassword(dto.newPassword);
    const code = await this.prisma.emailCode.findUnique({
      where: { resetTokenHash: sha256(dto.resetToken) },
    });
    if (
      !code ||
      code.purpose !== EmailCodePurpose.RESET_PASSWORD ||
      code.expiresAt.getTime() <= Date.now()
    ) {
      throw new AppException(
        AuthErrorCode.RESET_TOKEN_INVALID,
        'Şifre sıfırlama süren doldu. Baştan başla.',
      );
    }

    await this.prisma.emailCode.update({ where: { id: code.id }, data: { resetTokenHash: null } });
    await this.prisma.user.update({
      where: { id: code.userId },
      data: {
        passwordHash: await hashPassword(dto.newPassword),
        passwordChangedAt: new Date(),
        isEmailVerified: true,
        failedLoginCount: 0,
        lockedUntil: null,
      },
    });
    await this.tokens.revokeAll(code.userId);
  }

  /** Giriş yapmış kullanıcının şifre değiştirmesi; diğer cihazlardan çıkış yapılır, bu cihaz devam eder */
  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
    userAgent?: string,
  ): Promise<TokensDto> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: userWithRoles,
    });
    if (!(await verifyPassword(dto.currentPassword, user.passwordHash))) {
      throw new AppException(AuthErrorCode.PASSWORD_INCORRECT, 'Mevcut şifren hatalı.');
    }
    assertStrongPassword(dto.newPassword);

    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: await hashPassword(dto.newPassword), passwordChangedAt: new Date() },
    });
    await this.tokens.revokeAll(userId);
    return this.tokens.issue({ id: userId, roles: rolesOf(user) }, userAgent);
  }

  private async session(user: UserWithRoles, userAgent?: string): Promise<SessionDto> {
    const roles = rolesOf(user);
    const tokens = await this.tokens.issue({ id: user.id, roles }, userAgent);
    return { ...tokens, user: { id: user.id, email: user.email, fullName: user.fullName, roles } };
  }

  /** Bölüm listesi profile modülünde; burada yalnızca var mı diye okunur */
  private async assertDepartment(id: string): Promise<void> {
    const department = await this.prisma.department.findFirst({ where: { id, isActive: true } });
    if (!department) {
      throw new AppException(AuthErrorCode.DEPARTMENT_NOT_FOUND, 'Seçtiğin bölüm bulunamadı.');
    }
  }
}

function rolesOf(user: UserWithRoles): Role[] {
  return user.roles.map((r) => r.role as Role);
}

function assertUniversityEmail(email: string): void {
  if (!isUniversityEmail(email)) {
    throw new AppException(
      AuthErrorCode.EMAIL_NOT_UNIVERSITY,
      `Lütfen @${UNIVERSITY_EMAIL_DOMAIN} uzantılı adresini kullan.`,
    );
  }
}

function assertStrongPassword(password: string): void {
  if (!isValidPassword(password)) {
    throw new AppException(
      AuthErrorCode.PASSWORD_WEAK,
      'Şifre en az 8 karakter olmalı, en az bir harf ve bir rakam içermeli.',
    );
  }
}

function invalidCredentials(remainingAttempts?: number): AppException {
  const hint =
    remainingAttempts !== undefined && remainingAttempts <= 3
      ? ` ${remainingAttempts} deneme hakkın kaldı.`
      : '';
  return new AppException(
    AuthErrorCode.INVALID_CREDENTIALS,
    `E-posta veya şifre hatalı.${hint}`,
    HttpStatus.UNAUTHORIZED,
    remainingAttempts !== undefined ? [{ remainingAttempts }] : [],
  );
}

function accountLocked(ms: number): AppException {
  const minutes = Math.max(1, Math.ceil(ms / MINUTE_MS));
  return new AppException(
    AuthErrorCode.ACCOUNT_LOCKED,
    `Çok fazla hatalı deneme yapıldı. ${minutes} dakika sonra tekrar dene.`,
    HttpStatus.TOO_MANY_REQUESTS,
    [{ retryAfterSeconds: Math.ceil(ms / 1000) }],
  );
}

function cooldownFromNow(): Date {
  return new Date(Date.now() + AUTH_RULES.CODE_RESEND_SECONDS * 1000);
}
