import { HttpStatus, Injectable, type OnModuleInit } from '@nestjs/common';
import { foldSearchText, Role } from '@kampus/shared';
import {
  AppException,
  type AuthUser,
  AuditService,
  Paginated,
  UserLifecycleService,
} from '../../common/index.js';
import { type Business, Prisma } from '../../generated/prisma/client.js';
import { ApprovalStatus } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RolesService } from '../roles/roles.service.js';
import { CampaignsErrorCode } from './campaigns.errors.js';
import {
  type AdminListBusinessesQueryDto,
  type BusinessAdminDto,
  businessAdminInclude,
  type CreateBusinessDto,
  toBusinessAdminDto,
  type UpdateBusinessDto,
} from './dto/business-admin.dto.js';
import { type BusinessDto, toBusinessDto, type UpdateBusinessInfoDto } from './dto/business.dto.js';

/** Öğrencilere görünen işletme: silinmemiş ve etkin */
export const activeBusinessWhere = {
  deletedAt: null,
  isActive: true,
} satisfies Prisma.BusinessWhereInput;

const businessSearchText = (b: Pick<Business, 'name' | 'address' | 'description'>) =>
  foldSearchText(`${b.name} ${b.address} ${b.description}`);

export const businessNotFound = () =>
  new AppException(
    CampaignsErrorCode.BUSINESS_NOT_FOUND,
    'İşletme bulunamadı',
    HttpStatus.NOT_FOUND,
  );

const forbidden = () =>
  new AppException(
    CampaignsErrorCode.BUSINESS_FORBIDDEN,
    'Bu işletmeyi yönetme yetkin yok',
    HttpStatus.FORBIDDEN,
  );

/**
 * İşletmeler. Sahibi: Üye 5
 * Admin ekler ve sahiplerini atar (sahiplere BUSINESS rolü verilir, son işletmesinden çıkınca
 * geri alınır). Sahip yalnızca açıklama, adres, telefon, saat ve logoyu düzenler. ADMIN her
 * işletmeyi yönetebilir.
 */
@Injectable()
export class BusinessesService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly roles: RolesService,
    private readonly audit: AuditService,
    private readonly lifecycle: UserLifecycleService,
  ) {}

  onModuleInit(): void {
    this.lifecycle.onUserDeleted(async (userId) => {
      await this.prisma.businessOwner.deleteMany({ where: { userId } });
    });
  }

  async canManage(viewer: AuthUser | undefined, businessId: string): Promise<boolean> {
    if (!viewer) return false;
    if (viewer.roles.includes(Role.ADMIN)) return true;
    const count = await this.prisma.businessOwner.count({
      where: { businessId, userId: viewer.id },
    });
    return count > 0;
  }

  async assertCanManage(viewer: AuthUser, businessId: string): Promise<void> {
    if (!(await this.canManage(viewer, businessId))) throw forbidden();
  }

  async ownerIds(businessId: string): Promise<string[]> {
    const rows = await this.prisma.businessOwner.findMany({
      where: { businessId },
      select: { userId: true },
    });
    return rows.map((r) => r.userId);
  }

  /** Kampanya açılacak işletme: var ve etkin */
  async getActiveOrThrow(id: string): Promise<Business> {
    const business = await this.prisma.business.findFirst({ where: { id, deletedAt: null } });
    if (!business) throw businessNotFound();
    if (!business.isActive) {
      throw new AppException(
        CampaignsErrorCode.BUSINESS_INACTIVE,
        'İşletme pasif; kampanya açılamaz',
        HttpStatus.CONFLICT,
      );
    }
    return business;
  }

  /** Pasif işletmeyi yalnızca yöneticileri görür */
  async findOne(id: string, viewer?: AuthUser): Promise<BusinessDto> {
    const business = await this.prisma.business.findFirst({ where: { id, deletedAt: null } });
    if (!business) throw businessNotFound();
    const canManage = await this.canManage(viewer, id);
    if (!business.isActive && !canManage) throw businessNotFound();
    return toBusinessDto(business, canManage);
  }

  /** Profil → İşletmelerim */
  async managed(viewer: AuthUser): Promise<BusinessDto[]> {
    const rows = await this.prisma.business.findMany({
      where: { deletedAt: null, owners: { some: { userId: viewer.id } } },
      orderBy: { name: 'asc' },
    });
    return rows.map((row) => toBusinessDto(row, true));
  }

  async updateInfo(id: string, dto: UpdateBusinessInfoDto, viewer: AuthUser): Promise<BusinessDto> {
    const business = await this.prisma.business.findFirst({ where: { id, deletedAt: null } });
    if (!business) throw businessNotFound();
    await this.assertCanManage(viewer, id);
    const next = { ...business, ...dto };
    const updated = await this.prisma.business.update({
      where: { id },
      data: { ...dto, searchText: businessSearchText(next) },
    });
    return toBusinessDto(updated, true);
  }

  // ---------------------------------------------------------------- panel

  async adminList(query: AdminListBusinessesQueryDto): Promise<Paginated<BusinessAdminDto>> {
    const where: Prisma.BusinessWhereInput = {
      deletedAt: null,
      ...(query.search ? { searchText: { contains: foldSearchText(query.search) } } : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.business.findMany({
        where,
        include: businessAdminInclude,
        orderBy: { name: 'asc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.business.count({ where }),
    ]);
    return Paginated.of(rows.map(toBusinessAdminDto), total, query);
  }

  async create(dto: CreateBusinessDto, actorId: string): Promise<BusinessAdminDto> {
    const data = { description: '', ...dto };
    const created = await this.uniqueName(() =>
      this.prisma.business.create({
        data: { ...data, searchText: businessSearchText(data) },
        include: businessAdminInclude,
      }),
    );
    await this.audit.log({
      actorId,
      action: 'campaigns.business.create',
      targetType: 'BUSINESS',
      targetId: created.id,
    });
    return toBusinessAdminDto(created);
  }

  async update(id: string, dto: UpdateBusinessDto, actorId: string): Promise<BusinessAdminDto> {
    const business = await this.prisma.business.findFirst({ where: { id, deletedAt: null } });
    if (!business) throw businessNotFound();
    const next = { ...business, ...dto };
    const updated = await this.uniqueName(() =>
      this.prisma.business.update({
        where: { id },
        data: { ...dto, searchText: businessSearchText(next) },
        include: businessAdminInclude,
      }),
    );
    await this.audit.log({
      actorId,
      action: 'campaigns.business.update',
      targetType: 'BUSINESS',
      targetId: id,
    });
    return toBusinessAdminDto(updated);
  }

  /** Yayında kampanyası varken silinemez (önce pasife alın veya kampanya bitsin) */
  async remove(id: string, actorId: string, now = new Date()): Promise<void> {
    const business = await this.prisma.business.findFirst({ where: { id, deletedAt: null } });
    if (!business) throw businessNotFound();
    const live = await this.prisma.campaign.count({
      where: {
        businessId: id,
        deletedAt: null,
        status: { in: [ApprovalStatus.APPROVED, ApprovalStatus.PENDING] },
        endsAt: { gt: now },
      },
    });
    if (live > 0) {
      throw new AppException(
        CampaignsErrorCode.BUSINESS_HAS_ACTIVE_CAMPAIGNS,
        'İşletmenin yayında veya onay bekleyen kampanyası var',
        HttpStatus.CONFLICT,
      );
    }
    const owners = await this.ownerIds(id);
    await this.prisma.$transaction([
      this.prisma.business.update({ where: { id }, data: { deletedAt: new Date() } }),
      this.prisma.businessOwner.deleteMany({ where: { businessId: id } }),
    ]);
    await this.revokeIfNoLongerOwner(owners, actorId);
    await this.audit.log({
      actorId,
      action: 'campaigns.business.delete',
      targetType: 'BUSINESS',
      targetId: id,
    });
  }

  async setOwners(id: string, userIds: string[], actorId: string): Promise<BusinessAdminDto> {
    const business = await this.prisma.business.findFirst({ where: { id, deletedAt: null } });
    if (!business) throw businessNotFound();
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds }, deletedAt: null },
      select: { id: true },
    });
    if (users.length !== userIds.length) {
      throw new AppException(
        CampaignsErrorCode.BUSINESS_OWNER_NOT_FOUND,
        'Seçilen kullanıcılardan biri bulunamadı',
        HttpStatus.NOT_FOUND,
      );
    }
    const current = await this.ownerIds(id);
    const added = userIds.filter((userId) => !current.includes(userId));
    const removed = current.filter((userId) => !userIds.includes(userId));
    await this.prisma.$transaction([
      this.prisma.businessOwner.deleteMany({ where: { businessId: id, userId: { in: removed } } }),
      this.prisma.businessOwner.createMany({
        data: added.map((userId) => ({ businessId: id, userId })),
        skipDuplicates: true,
      }),
    ]);
    for (const userId of added) await this.roles.grant(userId, Role.BUSINESS, actorId);
    await this.revokeIfNoLongerOwner(removed, actorId);
    await this.audit.log({
      actorId,
      action: 'campaigns.business.owners',
      targetType: 'BUSINESS',
      targetId: id,
      meta: { added, removed },
    });
    const row = await this.prisma.business.findUniqueOrThrow({
      where: { id },
      include: businessAdminInclude,
    });
    return toBusinessAdminDto(row);
  }

  private async revokeIfNoLongerOwner(userIds: string[], actorId: string): Promise<void> {
    for (const userId of userIds) {
      const stillOwns = await this.prisma.businessOwner.count({ where: { userId } });
      if (stillOwns === 0) await this.roles.revoke(userId, Role.BUSINESS, actorId);
    }
  }

  private async uniqueName<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppException(
          CampaignsErrorCode.BUSINESS_NAME_TAKEN,
          'Bu adla bir işletme zaten var',
          HttpStatus.CONFLICT,
        );
      }
      throw error;
    }
  }
}
