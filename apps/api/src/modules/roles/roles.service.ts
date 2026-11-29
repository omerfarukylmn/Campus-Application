import { HttpStatus, Injectable } from '@nestjs/common';
import { Role } from '@kampus/shared';
import { AppException, AuditService } from '../../common/index.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { DutyNotifier } from './duty-notifier.service.js';
import { RolesErrorCode } from './roles.errors.js';

/** Dört rolün hepsi atanabilir. Topluluk, işletme ve yurt yöneticiliği rol değil görevdir. */
export const ASSIGNABLE_ROLES: readonly Role[] = [
  Role.STUDENT,
  Role.STAFF,
  Role.MODERATOR,
  Role.ADMIN,
];

/**
 * Rol atama — Sahibi: Üye 2
 * Rol değişikliği kullanıcının bir sonraki oturum yenilemesinde (en geç 15 dk) geçerli olur.
 * Yeni rol verilen kişiye bildirim ve e-posta gider (DutyNotifier).
 */
@Injectable()
export class RolesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifier: DutyNotifier,
  ) {}

  async rolesOf(userId: string): Promise<Role[]> {
    const rows = await this.prisma.userRole.findMany({ where: { userId } });
    return rows.map((row) => row.role as Role);
  }

  /** Kullanıcının rollerini verilen listeyle değiştirir */
  async setRoles(userId: string, requested: Role[], actorId: string): Promise<Role[]> {
    const roles = [...new Set(requested)];
    if (roles.length === 0) {
      throw new AppException(RolesErrorCode.ROLES_EMPTY, 'En az bir rol seçmelisin.');
    }
    const invalid = roles.filter((role) => !ASSIGNABLE_ROLES.includes(role));
    if (invalid.length > 0) {
      throw new AppException(
        RolesErrorCode.ROLE_NOT_ASSIGNABLE,
        `Bu rol atanamaz: ${invalid.join(', ')}`,
      );
    }

    const before = await this.currentRoles(userId);
    if (userId === actorId && before.includes(Role.ADMIN) && !roles.includes(Role.ADMIN)) {
      throw new AppException(
        RolesErrorCode.ROLE_SELF_DEMOTION,
        'Kendi admin yetkini kaldıramazsın. Başka bir admin yapmalı.',
      );
    }

    await this.prisma.$transaction([
      this.prisma.userRole.deleteMany({ where: { userId, role: { notIn: roles } } }),
      this.prisma.userRole.createMany({
        data: roles.map((role) => ({ userId, role })),
        skipDuplicates: true,
      }),
    ]);
    await this.audit.log({
      actorId,
      action: 'roles.update',
      targetType: 'USER',
      targetId: userId,
      meta: { before, after: roles },
    });
    await this.notifier.rolesGranted(
      userId,
      roles.filter((role) => !before.includes(role)),
    );
    return roles;
  }

  private async currentRoles(userId: string): Promise<Role[]> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      include: { roles: true },
    });
    if (!user) {
      throw new AppException(
        RolesErrorCode.ROLE_USER_NOT_FOUND,
        'Kullanıcı bulunamadı',
        HttpStatus.NOT_FOUND,
      );
    }
    return user.roles.map((row) => row.role as Role);
  }
}
