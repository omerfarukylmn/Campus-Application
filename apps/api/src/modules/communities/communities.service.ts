import { HttpStatus, Injectable, type OnModuleInit } from '@nestjs/common';
import { foldSearchText, Role } from '@kampus/shared';
import {
  AppException,
  AuditService,
  type AuthUser,
  Paginated,
  UserLifecycleService,
} from '../../common/index.js';
import { ApprovalStatus } from '../../generated/prisma/enums.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RolesService } from '../roles/roles.service.js';
import { CommunitiesErrorCode } from './communities.errors.js';
import {
  type AdminListCommunitiesQueryDto,
  type CommunityAdminDto,
  communityAdminInclude,
  type CreateCommunityDto,
  toCommunityAdminDto,
  type UpdateCommunityDto,
} from './dto/community-admin.dto.js';
import {
  type CommunityDto,
  communityInclude,
  type CommunityRecord,
  type CommunitySummaryDto,
  type FollowDto,
  toCommunityDto,
  toCommunitySummaryDto,
} from './dto/community.dto.js';
import type { ListCommunitiesQueryDto } from './dto/list-communities-query.dto.js';
import type { UpdateCommunityInfoDto } from './dto/update-community-info.dto.js';

const visible = { deletedAt: null, isActive: true } satisfies Prisma.CommunityWhereInput;

const forbidden = () =>
  new AppException(
    CommunitiesErrorCode.COMMUNITY_FORBIDDEN,
    'Bu topluluğu yönetme yetkin yok',
    HttpStatus.FORBIDDEN,
  );

const notFound = () =>
  new AppException(
    CommunitiesErrorCode.COMMUNITY_NOT_FOUND,
    'Topluluk bulunamadı',
    HttpStatus.NOT_FOUND,
  );

/**
 * Topluluklar, takip ve yöneticiler. Sahibi: Üye 3
 * Yönetici yetkisi rolden değil CommunityManager kaydından okunur (rol değişikliği token yenilenene
 * kadar gecikir); ADMIN her topluluğu yönetebilir. events modülü canManage/assertCanManage kullanır.
 */
@Injectable()
export class CommunitiesService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly roles: RolesService,
    private readonly lifecycle: UserLifecycleService,
  ) {}

  onModuleInit(): void {
    this.lifecycle.onUserDeleted(async (userId) => {
      await this.prisma.$transaction([
        this.prisma.communityFollower.deleteMany({ where: { userId } }),
        this.prisma.communityManager.deleteMany({ where: { userId } }),
      ]);
    });
  }

  // ---------------------------------------------------------------- herkese açık

  async list(
    query: ListCommunitiesQueryDto,
    viewer?: AuthUser,
  ): Promise<Paginated<CommunitySummaryDto>> {
    const where: Prisma.CommunityWhereInput = {
      ...visible,
      ...(query.category ? { category: query.category } : {}),
      ...(query.search ? { searchText: { contains: foldSearchText(query.search) } } : {}),
      ...(query.following ? { followers: { some: { userId: viewer?.id ?? '' } } } : {}),
    };
    if (query.following && !viewer) return Paginated.of([], 0, query);
    const [items, total] = await Promise.all([
      this.prisma.community.findMany({
        where,
        include: communityInclude(viewer?.id),
        orderBy: [{ followers: { _count: 'desc' } }, { name: 'asc' }],
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.community.count({ where }),
    ]);
    return Paginated.of(
      items.map((c) => toCommunitySummaryDto(c, viewer)),
      total,
      query,
    );
  }

  async findOne(id: string, viewer?: AuthUser): Promise<CommunityDto> {
    const community = await this.prisma.community.findFirst({
      where: { id, ...visible },
      include: communityInclude(viewer?.id),
    });
    if (!community) throw notFound();
    const now = new Date();
    const published = {
      communityId: id,
      status: ApprovalStatus.APPROVED,
      deletedAt: null,
      cancelledAt: null,
    } satisfies Prisma.EventWhereInput;
    const [upcoming, past] = await Promise.all([
      this.prisma.event.count({ where: { ...published, endsAt: { gte: now } } }),
      this.prisma.event.count({ where: { ...published, endsAt: { lt: now } } }),
    ]);
    return toCommunityDto(community, viewer, { upcoming, past });
  }

  /** Giriş yapan kullanıcının yönettiği topluluklar */
  async managed(viewer: AuthUser): Promise<CommunitySummaryDto[]> {
    const items = await this.prisma.community.findMany({
      where: { deletedAt: null, managers: { some: { userId: viewer.id } } },
      include: communityInclude(viewer.id),
      orderBy: { name: 'asc' },
    });
    return items.map((c) => toCommunitySummaryDto(c, viewer));
  }

  async follow(id: string, userId: string): Promise<FollowDto> {
    await this.getVisible(id);
    await this.prisma.communityFollower.createMany({
      data: [{ communityId: id, userId }],
      skipDuplicates: true,
    });
    return this.followState(id, true);
  }

  async unfollow(id: string, userId: string): Promise<FollowDto> {
    await this.prisma.communityFollower.deleteMany({ where: { communityId: id, userId } });
    return this.followState(id, false);
  }

  async updateInfo(
    id: string,
    dto: UpdateCommunityInfoDto,
    viewer: AuthUser,
  ): Promise<CommunityDto> {
    await this.assertCanManage(viewer, id);
    const current = await this.getVisible(id);
    const description = dto.description ?? current.description;
    await this.prisma.community.update({
      where: { id },
      data: {
        description: dto.description,
        instagram: dto.instagram,
        contactEmail: dto.contactEmail,
        searchText: searchTextOf(current.name, description),
      },
    });
    await this.audit.log({
      actorId: viewer.id,
      action: 'communities.update',
      targetType: 'COMMUNITY',
      targetId: id,
    });
    return this.findOne(id, viewer);
  }

  // ---------------------------------------------------------------- events modülü için

  async canManage(viewer: AuthUser | undefined, communityId: string): Promise<boolean> {
    if (!viewer) return false;
    if (viewer.roles.includes(Role.ADMIN)) return true;
    const count = await this.prisma.communityManager.count({
      where: { communityId, userId: viewer.id },
    });
    return count > 0;
  }

  async assertCanManage(viewer: AuthUser, communityId: string): Promise<void> {
    if (!(await this.canManage(viewer, communityId))) throw forbidden();
  }

  /** Etkinlik açılabilecek (silinmemiş ve etkin) topluluk */
  async getActiveOrThrow(id: string) {
    const community = await this.prisma.community.findFirst({ where: { id, deletedAt: null } });
    if (!community) throw notFound();
    if (!community.isActive) {
      throw new AppException(
        CommunitiesErrorCode.COMMUNITY_INACTIVE,
        'Topluluk pasif durumda; etkinlik açılamaz',
        HttpStatus.CONFLICT,
      );
    }
    return community;
  }

  async followerIds(communityId: string): Promise<string[]> {
    const rows = await this.prisma.communityFollower.findMany({
      where: { communityId },
      select: { userId: true },
    });
    return rows.map((row) => row.userId);
  }

  async managerIds(communityId: string): Promise<string[]> {
    const rows = await this.prisma.communityManager.findMany({
      where: { communityId },
      select: { userId: true },
    });
    return rows.map((row) => row.userId);
  }

  /** Arama: sorgu foldSearchText'ten geçmiş olmalı */
  async search(
    foldedQuery: string,
    limit: number,
  ): Promise<{ total: number; items: CommunityRecord[] }> {
    const where = { ...visible, searchText: { contains: foldedQuery } };
    const [items, total] = await Promise.all([
      this.prisma.community.findMany({
        where,
        include: communityInclude(),
        orderBy: { followers: { _count: 'desc' } },
        take: limit,
      }),
      this.prisma.community.count({ where }),
    ]);
    return { total, items };
  }

  // ---------------------------------------------------------------- panel

  async adminList(query: AdminListCommunitiesQueryDto): Promise<Paginated<CommunityAdminDto>> {
    const where: Prisma.CommunityWhereInput = {
      deletedAt: null,
      ...(query.search ? { searchText: { contains: foldSearchText(query.search) } } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.community.findMany({
        where,
        include: communityAdminInclude,
        orderBy: { name: 'asc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.community.count({ where }),
    ]);
    return Paginated.of(items.map(toCommunityAdminDto), total, query);
  }

  async create(dto: CreateCommunityDto, actorId: string): Promise<CommunityAdminDto> {
    await this.assertNameFree(dto.name);
    const community = await this.prisma.community.create({
      data: { ...dto, searchText: searchTextOf(dto.name, dto.description) },
      include: communityAdminInclude,
    });
    await this.audit.log({
      actorId,
      action: 'communities.create',
      targetType: 'COMMUNITY',
      targetId: community.id,
    });
    return toCommunityAdminDto(community);
  }

  async update(id: string, dto: UpdateCommunityDto, actorId: string): Promise<CommunityAdminDto> {
    const current = await this.getOrThrow(id);
    if (dto.name && dto.name !== current.name) await this.assertNameFree(dto.name);
    const community = await this.prisma.community.update({
      where: { id },
      data: {
        ...dto,
        searchText: searchTextOf(dto.name ?? current.name, dto.description ?? current.description),
      },
      include: communityAdminInclude,
    });
    await this.audit.log({
      actorId,
      action: 'communities.update',
      targetType: 'COMMUNITY',
      targetId: id,
    });
    return toCommunityAdminDto(community);
  }

  /** Yaklaşan yayında etkinliği varsa silinemez; önce etkinlikler iptal edilmeli */
  async remove(id: string, actorId: string): Promise<void> {
    await this.getOrThrow(id);
    const upcoming = await this.prisma.event.count({
      where: {
        communityId: id,
        deletedAt: null,
        cancelledAt: null,
        status: ApprovalStatus.APPROVED,
        endsAt: { gte: new Date() },
      },
    });
    if (upcoming > 0) {
      throw new AppException(
        CommunitiesErrorCode.COMMUNITY_HAS_UPCOMING_EVENTS,
        `Topluluğun ${upcoming} yaklaşan etkinliği var; önce onları iptal edin`,
        HttpStatus.CONFLICT,
      );
    }
    const managers = await this.managerIds(id);
    await this.prisma.$transaction([
      this.prisma.community.update({ where: { id }, data: { deletedAt: new Date() } }),
      this.prisma.communityManager.deleteMany({ where: { communityId: id } }),
    ]);
    await this.revokeIfNoLongerManager(managers, actorId);
    await this.audit.log({
      actorId,
      action: 'communities.delete',
      targetType: 'COMMUNITY',
      targetId: id,
    });
  }

  /**
   * Yöneticileri belirler. Yeni yöneticiye COMMUNITY_MANAGER rolü verilir; başka topluluk
   * yönetmeyen eski yöneticiden rol geri alınır.
   */
  async setManagers(id: string, userIds: string[], actorId: string): Promise<CommunityAdminDto> {
    await this.getOrThrow(id);
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds }, deletedAt: null },
      select: { id: true },
    });
    if (users.length !== userIds.length) {
      throw new AppException(
        CommunitiesErrorCode.COMMUNITY_MANAGER_NOT_FOUND,
        'Seçilen kullanıcılardan biri bulunamadı',
        HttpStatus.NOT_FOUND,
      );
    }
    const current = await this.managerIds(id);
    const added = userIds.filter((userId) => !current.includes(userId));
    const removed = current.filter((userId) => !userIds.includes(userId));

    await this.prisma.$transaction([
      this.prisma.communityManager.deleteMany({
        where: { communityId: id, userId: { in: removed } },
      }),
      this.prisma.communityManager.createMany({
        data: added.map((userId) => ({ communityId: id, userId })),
        skipDuplicates: true,
      }),
    ]);
    for (const userId of added) await this.roles.grant(userId, Role.COMMUNITY_MANAGER, actorId);
    await this.revokeIfNoLongerManager(removed, actorId);

    await this.audit.log({
      actorId,
      action: 'communities.managers',
      targetType: 'COMMUNITY',
      targetId: id,
      meta: { added, removed },
    });
    const community = await this.prisma.community.findUniqueOrThrow({
      where: { id },
      include: communityAdminInclude,
    });
    return toCommunityAdminDto(community);
  }

  // ---------------------------------------------------------------- yardımcılar

  private async revokeIfNoLongerManager(userIds: string[], actorId: string): Promise<void> {
    for (const userId of userIds) {
      const stillManages = await this.prisma.communityManager.count({ where: { userId } });
      if (stillManages === 0) await this.roles.revoke(userId, Role.COMMUNITY_MANAGER, actorId);
    }
  }

  private async followState(id: string, following: boolean): Promise<FollowDto> {
    const followerCount = await this.prisma.communityFollower.count({
      where: { communityId: id },
    });
    return { following, followerCount };
  }

  private async assertNameFree(name: string): Promise<void> {
    const existing = await this.prisma.community.findFirst({
      where: { name: { equals: name, mode: 'insensitive' } },
    });
    if (existing) {
      throw new AppException(
        CommunitiesErrorCode.COMMUNITY_NAME_TAKEN,
        'Bu adla bir topluluk zaten var',
        HttpStatus.CONFLICT,
      );
    }
  }

  private async getVisible(id: string) {
    const community = await this.prisma.community.findFirst({ where: { id, ...visible } });
    if (!community) throw notFound();
    return community;
  }

  private async getOrThrow(id: string) {
    const community = await this.prisma.community.findFirst({ where: { id, deletedAt: null } });
    if (!community) throw notFound();
    return community;
  }
}

export function searchTextOf(name: string, description: string): string {
  return foldSearchText(`${name} ${description}`);
}
