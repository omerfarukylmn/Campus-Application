import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import type { Role } from '@kampus/shared';
import { AppException, type JwtPayload } from '../../common/index.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuthErrorCode } from './auth.errors.js';
import type { TokensDto } from './dto/session.dto.js';
import { randomToken, sha256 } from './tokens.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Erişim (JWT, 15 dk) ve yenileme anahtarlarını üretir, döndürür, iptal eder. Sahibi: Üye 2
 * users (askıya alma) ve profile (hesap silme) modülleri revokeAll() için bunu kullanır.
 */
@Injectable()
export class TokenService {
  private readonly refreshTtlMs: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    config: ConfigService,
  ) {
    this.refreshTtlMs = config.get<number>('JWT_REFRESH_TTL_DAYS', 30) * DAY_MS;
  }

  /** Yeni bir oturum (yeni aile) açar */
  async issue(user: { id: string; roles: Role[] }, userAgent?: string): Promise<TokensDto> {
    return this.createPair(user, randomUUID(), userAgent);
  }

  /**
   * Yenileme anahtarını kullanıp yenisini verir (rotation). Roller veritabanından yeniden okunur.
   * İptal edilmiş bir anahtar tekrar gelirse çalınmış sayılır ve o oturum ailesinin tamamı kapatılır.
   */
  async rotate(rawToken: string, userAgent?: string): Promise<TokensDto> {
    const now = new Date();
    const token = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(rawToken) },
      include: { user: { include: { roles: true } } },
    });
    if (!token) throw invalidRefresh();

    if (token.revokedAt) {
      await this.prisma.refreshToken.updateMany({
        where: { familyId: token.familyId, revokedAt: null },
        data: { revokedAt: now },
      });
      throw invalidRefresh();
    }
    if (token.expiresAt <= now) throw invalidRefresh();

    const { user } = token;
    if (user.deletedAt || user.suspendedAt) {
      await this.revokeAll(user.id);
      throw invalidRefresh();
    }

    // Aynı anahtarla eşzamanlı iki istek gelirse yalnızca biri yenilenir
    const revoked = await this.prisma.refreshToken.updateMany({
      where: { id: token.id, revokedAt: null },
      data: { revokedAt: now },
    });
    if (revoked.count === 0) throw invalidRefresh();

    return this.createPair(
      { id: user.id, roles: user.roles.map((r) => r.role as Role) },
      token.familyId,
      userAgent ?? token.userAgent ?? undefined,
    );
  }

  /** Çıkış: yalnızca bu cihazın oturumunu kapatır. Anahtar bulunamazsa sessizce geçer. */
  async revoke(rawToken: string): Promise<void> {
    const token = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(rawToken) },
    });
    if (!token) return;
    await this.prisma.refreshToken.updateMany({
      where: { familyId: token.familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  /** Kullanıcının bütün cihazlardaki oturumlarını kapatır (şifre değişimi, askıya alma, hesap silme) */
  async revokeAll(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async createPair(
    user: { id: string; roles: Role[] },
    familyId: string,
    userAgent?: string,
  ): Promise<TokensDto> {
    const payload: JwtPayload = { sub: user.id, roles: user.roles };
    const accessToken = await this.jwt.signAsync(payload);
    const refreshToken = randomToken();
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: sha256(refreshToken),
        familyId,
        expiresAt: new Date(Date.now() + this.refreshTtlMs),
        userAgent: userAgent?.slice(0, 200),
      },
    });
    return { accessToken, refreshToken };
  }
}

function invalidRefresh(): AppException {
  return new AppException(
    AuthErrorCode.REFRESH_TOKEN_INVALID,
    'Oturumun sona erdi. Lütfen tekrar giriş yap.',
    HttpStatus.UNAUTHORIZED,
  );
}
