import { HttpStatus, Injectable } from '@nestjs/common';
import type { Role } from '@kampus/shared';
import { AppException, AuditService, Paginated, toOrderBy } from '../../common/index.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { TokenService } from '../auth/token.service.js';
import { RolesService } from '../roles/roles.service.js';
import {
  type AuditLogDto,
  auditLogInclude,
  type ListAuditLogsQueryDto,
  toAuditLogDto,
} from './dto/audit-log.dto.js';
import type { ListUsersQueryDto } from './dto/list-users-query.dto.js';
import {
  type PublicProfileDto,
  publicProfileInclude,
  toPublicProfileDto,
} from './dto/public-profile.dto.js';
import { toUserAdminDto, type UserAdminDto, userAdminInclude } from './dto/user-admin.dto.js';
import { UsersErrorCode } from './users.errors.js';

const SORTABLE_FIELDS = ['fullName', 'email', 'createdAt', 'lastLoginAt'] as const;

/**
 * Panelden kullanıcı yönetimi: arama, rol atama, askıya alma, işlem kayıtları; uygulamada başka
 * bir kullanıcının profil sayfası. Sahibi: Üye 2
 */
@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly roles: RolesService,
    private readonly tokens: TokenService,
  ) {}

  /** Profil sayfası (yorumlarda ada dokununca). Silinmiş veya askıdaki hesap görünmez. */
  async publicProfile(id: string, viewerId: string): Promise<PublicProfileDto> {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null, suspendedAt: null, isEmailVerified: true },
      include: publicProfileInclude,
    });
    if (!user) {
      throw new AppException(
        UsersErrorCode.USER_NOT_FOUND,
        'Kullanıcı bulunamadı',
        HttpStatus.NOT_FOUND,
      );
    }
    return toPublicProfileDto(user, viewerId);
  }

  async findAll(query: ListUsersQueryDto): Promise<Paginated<UserAdminDto>> {
    const where: Prisma.UserWhereInput = { deletedAt: null };
    const search = query.search?.trim();
    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search.toLowerCase() } },
      ];
    }
    if (query.role) where.roles = { some: { role: query.role } };
    if (query.status === 'suspended') where.suspendedAt = { not: null };
    if (query.status === 'active')
      Object.assign(where, { suspendedAt: null, isEmailVerified: true });
    if (query.status === 'unverified') where.isEmailVerified = false;

    const orderBy = toOrderBy(query.sort, SORTABLE_FIELDS, { createdAt: 'desc' });
    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        orderBy,
        skip: query.skip,
        take: query.limit,
        include: userAdminInclude,
      }),
      this.prisma.user.count({ where }),
    ]);
    return Paginated.of(users.map(toUserAdminDto), total, query);
  }

  async findOne(id: string): Promise<UserAdminDto> {
    return toUserAdminDto(await this.getOrThrow(id));
  }

  async setRoles(id: string, roles: Role[], actorId: string): Promise<UserAdminDto> {
    await this.getOrThrow(id);
    await this.roles.setRoles(id, roles, actorId);
    return this.findOne(id);
  }

  /** Askıya alınan kullanıcının bütün oturumları kapanır; tekrar giriş yapamaz */
  async suspend(id: string, reason: string, actorId: string): Promise<UserAdminDto> {
    if (id === actorId) {
      throw new AppException(UsersErrorCode.USER_SELF_SUSPEND, 'Kendi hesabını askıya alamazsın.');
    }
    await this.getOrThrow(id);
    await this.prisma.user.update({
      where: { id },
      data: { suspendedAt: new Date(), suspendReason: reason },
    });
    await this.tokens.revokeAll(id);
    await this.audit.log({
      actorId,
      action: 'users.suspend',
      targetType: 'USER',
      targetId: id,
      meta: { reason },
    });
    return this.findOne(id);
  }

  async unsuspend(id: string, actorId: string): Promise<UserAdminDto> {
    await this.getOrThrow(id);
    await this.prisma.user.update({
      where: { id },
      data: { suspendedAt: null, suspendReason: null },
    });
    await this.audit.log({ actorId, action: 'users.unsuspend', targetType: 'USER', targetId: id });
    return this.findOne(id);
  }

  async auditLogs(query: ListAuditLogsQueryDto): Promise<Paginated<AuditLogDto>> {
    const where: Prisma.AuditLogWhereInput = {
      action: query.action ? { startsWith: query.action } : undefined,
      targetType: query.targetType,
      targetId: query.targetId,
      actorId: query.actorId,
    };
    const [logs, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: query.skip,
        take: query.limit,
        include: auditLogInclude,
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return Paginated.of(logs.map(toAuditLogDto), total, query);
  }

  private async getOrThrow(id: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      include: userAdminInclude,
    });
    if (!user) {
      throw new AppException(
        UsersErrorCode.USER_NOT_FOUND,
        'Kullanıcı bulunamadı',
        HttpStatus.NOT_FOUND,
      );
    }
    return user;
  }
}
