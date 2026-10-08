import { HttpStatus, Injectable } from '@nestjs/common';
import { Role } from '@kampus/shared';
import { AppException, AuditService } from '../../common/index.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RolesErrorCode } from './roles.errors.js';

/** GUEST giriş yapmamış kişidir; kullanıcıya atanmaz */
export const ASSIGNABLE_ROLES: readonly Role[] = [
  Role.STUDENT,
  Role.STAFF,
  Role.COMMUNITY_MANAGER,
  Role.BUSINESS,
  Role.DORM_MANAGER,
  Role.MODERATOR,
  Role.ADMIN,
];

/**
 * Rol atama ve kaldırma — Sahibi: Üye 2
 * Diğer modüller (ör. communities topluluk yöneticisi atarken) rolleri yalnızca bu servisle değiştirir.
 * Rol değişikliği kullanıcının bir sonraki oturum yenilemesinde (en geç 15 dk) geçerli olur.
 */
@Injectable()
export class RolesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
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
    return roles;
  }

  /** Tek bir rol ekler (zaten varsa bir şey yapmaz) */
  async grant(userId: string, role: Role, actorId: string): Promise<void> {
    const before = await this.currentRoles(userId);
    if (before.includes(role)) return;
    await this.setRoles(userId, [...before, role], actorId);
  }

  /** Tek bir rolü kaldırır; son rolse kullanıcı STUDENT olarak kalır */
  async revoke(userId: string, role: Role, actorId: string): Promise<void> {
    const before = await this.currentRoles(userId);
    if (!before.includes(role)) return;
    const after = before.filter((r) => r !== role);
    await this.setRoles(userId, after.length > 0 ? after : [Role.STUDENT], actorId);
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
