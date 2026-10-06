import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException, AuditService, UserLifecycleService } from '../../common/index.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { TokenService } from '../auth/token.service.js';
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

  async update(userId: string, dto: UpdateProfileDto): Promise<ProfileDto> {
    await this.me(userId);
    if (dto.departmentId) {
      const department = await this.prisma.department.findFirst({
        where: { id: dto.departmentId, isActive: true },
      });
      if (!department) {
        throw new AppException(ProfileErrorCode.DEPARTMENT_NOT_FOUND, 'Seçtiğin bölüm bulunamadı.');
      }
    }

    const profile = {
      departmentId: dto.departmentId,
      classYear: dto.classYear,
      interests: dto.interests,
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
    await this.me(userId);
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
    await this.audit.log({
      actorId: userId,
      action: 'profile.delete',
      targetType: 'USER',
      targetId: userId,
    });
    await this.lifecycle.userDeleted(userId);
  }
}
