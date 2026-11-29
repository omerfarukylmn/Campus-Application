import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException, AuditService, UserLifecycleService } from '../../common/index.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { TokenService } from '../auth/token.service.js';
import { MediaService } from '../media/media.service.js';
import { type ProfileDto, profileInclude, toProfileDto } from './dto/profile.dto.js';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';
import { ProfileErrorCode } from './profile.errors.js';

/** Kullanıcının kendi profili ve hesap silme. Sahibi: Üye 2 */
@Injectable()
export class ProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly tokens: TokenService,
    private readonly lifecycle: UserLifecycleService,
    private readonly media: MediaService,
  ) {}

  async me(userId: string): Promise<ProfileDto> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      include: profileInclude,
    });
    if (!user) {
      throw new AppException(
        ProfileErrorCode.PROFILE_NOT_FOUND,
        'Profil bulunamadı',
        HttpStatus.NOT_FOUND,
      );
    }
    return toProfileDto(user);
  }

  async update(userId: string, dto: UpdateProfileDto, origin = ''): Promise<ProfileDto> {
    const current = await this.me(userId);
    if (dto.departmentId) {
      const department = await this.prisma.department.findFirst({
        where: { id: dto.departmentId, isActive: true },
      });
      if (!department) {
        throw new AppException(ProfileErrorCode.DEPARTMENT_NOT_FOUND, 'Seçtiğin bölüm bulunamadı.');
      }
    }

    const avatarUrl = await this.nextPhoto(
      userId,
      current.avatarUrl,
      dto.avatarUrl,
      'AVATAR',
      origin,
    );
    const coverUrl = await this.nextPhoto(userId, current.coverUrl, dto.coverUrl, 'COVER', origin);
    const profile = {
      departmentId: dto.departmentId,
      classYear: dto.classYear,
      interests: dto.interests,
      avatarUrl,
      coverUrl,
    };
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        fullName: dto.fullName,
        profile: { upsert: { create: profile, update: profile } },
      },
      include: profileInclude,
    });
    return toProfileDto(user);
  }

  /**
   * Hesabı siler: kişisel bilgiler hemen temizlenir (KVKK), oturumlar kapanır, diğer modüller
   * UserLifecycleService üzerinden kendi içeriklerini siler. Kayıt satırı yabancı anahtarlar için kalır.
   */
  async deleteAccount(userId: string): Promise<void> {
    const current = await this.me(userId);
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        deletedAt: new Date(),
        email: `silindi-${userId}@silinmis.invalid`,
        fullName: 'Silinmiş kullanıcı',
        passwordHash: 'silindi',
        isEmailVerified: false,
        roles: { deleteMany: {} },
        profile: {
          update: {
            departmentId: null,
            classYear: null,
            interests: [],
            avatarUrl: null,
            coverUrl: null,
          },
        },
      },
    });
    await this.tokens.revokeAll(userId);
    // Profil ve kapak fotoğrafı bir sonraki temizlikte depodan silinir
    await this.media.release(
      [current.avatarUrl, current.coverUrl].filter((url): url is string => !!url),
    );
    await this.audit.log({
      actorId: userId,
      action: 'profile.delete',
      targetType: 'USER',
      targetId: userId,
    });
    await this.lifecycle.userDeleted(userId);
  }

  /**
   * Yeni profil/kapak fotoğrafı: kişinin bu amaçla yüklediği dosya olmalı (MediaService.claim).
   * Eskisi bırakılır (temizlikte silinir). undefined: değişmedi, null: kaldırıldı.
   */
  private async nextPhoto(
    userId: string,
    current: string | null,
    requested: string | null | undefined,
    purpose: 'AVATAR' | 'COVER',
    origin: string,
  ): Promise<string | null | undefined> {
    if (requested === undefined || requested === current) return undefined;
    const [claimed = null] = requested
      ? await this.media.claim(userId, [requested], purpose, origin)
      : [];
    if (current) await this.media.release([current]);
    return claimed;
  }
}
