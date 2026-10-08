import { HttpStatus, Injectable } from '@nestjs/common';
import { foldSearchText, KYK_TIERS, Role } from '@kampus/shared';
import { AppException, AuditService, Paginated } from '../../common/index.js';
import { Prisma } from '../../generated/prisma/client.js';
import { ApprovalStatus, NotificationType } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { RolesService } from '../roles/roles.service.js';
import { DormsErrorCode } from './dorms.errors.js';
import {
  dormAdminInclude,
  dormInclude,
  readSnapshot,
  revisionInclude,
  toDormAdminDto,
  toDormRevisionDto,
  toKykTariffDto,
} from './dorms.mapper.js';
import { dormNotFound, dormSearchText, DormsService, roomsCreateData } from './dorms.service.js';
import type { DormAdminDto, DormRevisionDto } from './dto/dorm-admin.dto.js';
import type {
  AdminListDormsQueryDto,
  AdminListRevisionsQueryDto,
  CreateDormDto,
  UpdateDormDto,
  UpdateKykTariffDto,
} from './dto/dorm-input.dto.js';
import type { KykTariffDto } from './dto/dorm.dto.js';

/** Yurt yetkilisinin onaylanan fiyatlarının kaynağı (uygulamada "Kaynak: …") */
export const MANAGER_PRICE_SOURCE = 'Yurt yetkilisi';

const revisionNotFound = () =>
  new AppException(
    DormsErrorCode.DORM_REVISION_NOT_FOUND,
    'Güncelleme talebi bulunamadı',
    HttpStatus.NOT_FOUND,
  );

/**
 * Yurtlar — panel. Sahibi: Üye 6
 * Yönetici yurdu ekler, düzenler ve yetkililerini atar (yetkiliye DORM_MANAGER rolü verilir, son
 * yurdundan çıkınca geri alınır). Yetkilinin güncelleme taleplerini yönetici ya da moderatör onaylar;
 * onaylanan bilgiler yurda aynen uygulanır. KYK ücret tarifesi tek satırdır ve buradan güncellenir.
 */
@Injectable()
export class DormsAdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly dorms: DormsService,
    private readonly roles: RolesService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async list(query: AdminListDormsQueryDto): Promise<Paginated<DormAdminDto>> {
    const where: Prisma.DormWhereInput = {
      deletedAt: null,
      ...(query.type ? { type: query.type } : {}),
      ...(query.active !== undefined ? { isActive: query.active } : {}),
      ...(query.search ? { searchText: { contains: foldSearchText(query.search) } } : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.dorm.findMany({
        where,
        include: dormAdminInclude,
        orderBy: [{ type: 'asc' }, { name: 'asc' }],
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.dorm.count({ where }),
    ]);
    const ctx = await this.dorms.viewContext(rows.map((r) => r.id));
    return Paginated.of(
      rows.map((row) => toDormAdminDto(row, ctx)),
      total,
      query,
    );
  }

  async findOne(id: string): Promise<DormAdminDto> {
    const row = await this.prisma.dorm.findFirst({
      where: { id, deletedAt: null },
      include: dormAdminInclude,
    });
    if (!row) throw dormNotFound();
    return toDormAdminDto(row, await this.dorms.viewContext([id]));
  }

  async create(dto: CreateDormDto, actorId: string): Promise<DormAdminDto> {
    const { rooms, ...rest } = dto;
    await this.assertPlaceFree(rest.placeId ?? null);
    const data = {
      description: '',
      ...rest,
      kykTier: rest.type === 'KYK' ? (rest.kykTier ?? null) : null,
    };
    const hasPrices = rest.type === 'PRIVATE' && (rooms ?? []).some((r) => r.priceKurus);
    const created = await this.uniqueName(() =>
      this.prisma.dorm.create({
        data: {
          ...data,
          searchText: dormSearchText({ name: data.name, address: data.address ?? null }),
          pricesUpdatedAt: hasPrices ? new Date() : null,
          rooms: { createMany: { data: roomsCreateData(rest.type, rooms ?? []) } },
        },
        select: { id: true },
      }),
    );
    await this.audit.log({
      actorId,
      action: 'dorms.create',
      targetType: 'DORM',
      targetId: created.id,
    });
    return this.findOne(created.id);
  }

  async update(id: string, dto: UpdateDormDto, actorId: string): Promise<DormAdminDto> {
    const dorm = await this.prisma.dorm.findFirst({ where: { id, deletedAt: null } });
    if (!dorm) throw dormNotFound();
    const { rooms, ...rest } = dto;
    if (rest.placeId !== undefined) await this.assertPlaceFree(rest.placeId, id);
    const type = rest.type ?? dorm.type;
    const next = { ...dorm, ...rest };
    const pricesChanged = rooms !== undefined || rest.priceNote !== undefined;
    await this.uniqueName(() =>
      this.prisma.dorm.update({
        where: { id },
        data: {
          ...rest,
          ...(type === 'PRIVATE' ? { kykTier: null } : {}),
          searchText: dormSearchText(next),
          ...(pricesChanged ? { pricesUpdatedAt: new Date() } : {}),
          rooms:
            rooms !== undefined
              ? { deleteMany: {}, createMany: { data: roomsCreateData(type, rooms) } }
              : type === 'KYK' && dorm.type !== 'KYK'
                ? { updateMany: { where: {}, data: { priceKurus: null } } }
                : undefined,
        },
      }),
    );
    await this.audit.log({ actorId, action: 'dorms.update', targetType: 'DORM', targetId: id });
    return this.findOne(id);
  }

  /** Yumuşak silme: yetkililer çıkarılır, haritadaki nokta serbest kalır */
  async remove(id: string, actorId: string): Promise<void> {
    const dorm = await this.prisma.dorm.findFirst({ where: { id, deletedAt: null } });
    if (!dorm) throw dormNotFound();
    const managers = await this.dorms.managerIds(id);
    await this.prisma.$transaction([
      this.prisma.dorm.update({
        where: { id },
        data: { deletedAt: new Date(), isActive: false, placeId: null },
      }),
      this.prisma.dormManager.deleteMany({ where: { dormId: id } }),
      this.prisma.dormRevision.updateMany({
        where: { dormId: id, status: ApprovalStatus.PENDING },
        data: {
          status: ApprovalStatus.REJECTED,
          rejectReason: 'Yurt kaldırıldı',
          reviewedAt: new Date(),
        },
      }),
    ]);
    await this.revokeIfNoLongerManager(managers, actorId);
    await this.audit.log({ actorId, action: 'dorms.delete', targetType: 'DORM', targetId: id });
  }

  async setManagers(id: string, userIds: string[], actorId: string): Promise<DormAdminDto> {
    const dorm = await this.prisma.dorm.findFirst({ where: { id, deletedAt: null } });
    if (!dorm) throw dormNotFound();
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds }, deletedAt: null },
      select: { id: true },
    });
    if (users.length !== userIds.length) {
      throw new AppException(
        DormsErrorCode.DORM_MANAGER_NOT_FOUND,
        'Seçilen kullanıcılardan biri bulunamadı',
        HttpStatus.NOT_FOUND,
      );
    }
    const current = await this.dorms.managerIds(id);
    const added = userIds.filter((userId) => !current.includes(userId));
    const removed = current.filter((userId) => !userIds.includes(userId));
    await this.prisma.$transaction([
      this.prisma.dormManager.deleteMany({ where: { dormId: id, userId: { in: removed } } }),
      this.prisma.dormManager.createMany({
        data: added.map((userId) => ({ dormId: id, userId })),
        skipDuplicates: true,
      }),
    ]);
    for (const userId of added) await this.roles.grant(userId, Role.DORM_MANAGER, actorId);
    await this.revokeIfNoLongerManager(removed, actorId);
    if (added.length > 0) {
      await this.notifications.notify(added, {
        type: NotificationType.SYSTEM,
        title: 'Yurt yetkilisi oldun',
        body: `${dorm.name} bilgilerini ve fiyatlarını uygulamadan güncelleyebilirsin.`,
        route: `/dorms/${id}`,
      });
    }
    await this.audit.log({
      actorId,
      action: 'dorms.managers',
      targetType: 'DORM',
      targetId: id,
      meta: { added, removed },
    });
    return this.findOne(id);
  }

  // ---------------------------------------------------------------- güncelleme talepleri

  async revisions(query: AdminListRevisionsQueryDto): Promise<Paginated<DormRevisionDto>> {
    const status = query.status ?? 'PENDING';
    const where: Prisma.DormRevisionWhereInput = { status, dorm: { deletedAt: null } };
    const [rows, total] = await Promise.all([
      this.prisma.dormRevision.findMany({
        where,
        include: { ...revisionInclude, dorm: { include: dormInclude } },
        orderBy: status === 'PENDING' ? { updatedAt: 'asc' } : { reviewedAt: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.dormRevision.count({ where }),
    ]);
    return Paginated.of(rows.map(toDormRevisionDto), total, query);
  }

  /** Talepteki bilgiler yurda aynen uygulanır; fiyat tarihi bugün olur */
  async approve(id: string, actorId: string, now = new Date()): Promise<DormRevisionDto> {
    const revision = await this.pendingOrThrow(id);
    const changes = readSnapshot(revision.changes);
    const dorm = revision.dorm;
    await this.prisma.$transaction([
      this.prisma.dorm.update({
        where: { id: dorm.id },
        data: {
          description: changes.description,
          phone: changes.phone,
          email: changes.email,
          website: changes.website,
          amenities: changes.amenities,
          priceNote: changes.priceNote,
          hasVacancy: changes.hasVacancy,
          photos: changes.photos,
          pricesUpdatedAt: now,
          priceSource: MANAGER_PRICE_SOURCE,
          rooms: {
            deleteMany: {},
            createMany: { data: roomsCreateData(dorm.type, changes.rooms) },
          },
        },
      }),
      this.prisma.dormRevision.update({
        where: { id },
        data: {
          status: ApprovalStatus.APPROVED,
          reviewedAt: now,
          reviewedById: actorId,
          rejectReason: null,
        },
      }),
    ]);
    await this.audit.log({
      actorId,
      action: 'dorms.revision.approve',
      targetType: 'DORM',
      targetId: dorm.id,
      meta: { revisionId: id },
    });
    await this.notifications.notify(await this.recipients(dorm.id, revision.authorId), {
      type: NotificationType.SYSTEM,
      title: 'Yurt bilgilerin onaylandı',
      body: `${dorm.name} için gönderdiğin bilgiler artık uygulamada.`,
      route: `/dorms/${dorm.id}`,
    });
    return this.revisionDto(id);
  }

  async reject(id: string, reason: string, actorId: string): Promise<DormRevisionDto> {
    const revision = await this.pendingOrThrow(id);
    await this.prisma.dormRevision.update({
      where: { id },
      data: {
        status: ApprovalStatus.REJECTED,
        reviewedAt: new Date(),
        reviewedById: actorId,
        rejectReason: reason,
      },
    });
    await this.audit.log({
      actorId,
      action: 'dorms.revision.reject',
      targetType: 'DORM',
      targetId: revision.dormId,
      meta: { revisionId: id, reason },
    });
    await this.notifications.notify(await this.recipients(revision.dormId, revision.authorId), {
      type: NotificationType.SYSTEM,
      title: 'Yurt güncellemen onaylanmadı',
      body: `${revision.dorm.name}: ${reason}`,
      route: `/dorms/edit/${revision.dormId}`,
    });
    return this.revisionDto(id);
  }

  // ---------------------------------------------------------------- KYK tarifesi

  async updateTariff(dto: UpdateKykTariffDto, actorId: string): Promise<KykTariffDto> {
    const tiers = [...dto.tiers].sort((a, b) => a.tier - b.tier);
    const complete = KYK_TIERS.every((tier, index) => tiers[index]?.tier === tier);
    if (!complete) {
      throw new AppException(
        DormsErrorCode.KYK_TARIFF_INVALID,
        'Tarifede Tip 1–6 her biri bir kez yer almalı',
        HttpStatus.BAD_REQUEST,
      );
    }
    const data = {
      period: dto.period,
      source: dto.source,
      isOfficial: dto.isOfficial,
      note: dto.note ?? '',
      tiers: tiers.map(({ tier, priceKurus }) => ({ tier, priceKurus })),
    };
    const row = await this.prisma.kykTariff.upsert({
      where: { id: 1 },
      create: { id: 1, ...data },
      update: data,
    });
    await this.audit.log({
      actorId,
      action: 'dorms.tariff.update',
      targetType: 'KYK_TARIFF',
      targetId: '1',
      meta: { period: dto.period, isOfficial: dto.isOfficial },
    });
    return toKykTariffDto(row);
  }

  // ---------------------------------------------------------------- yardımcılar

  private async pendingOrThrow(id: string) {
    const revision = await this.prisma.dormRevision.findUnique({
      where: { id },
      include: { dorm: { include: dormInclude } },
    });
    if (!revision || revision.dorm.deletedAt) throw revisionNotFound();
    if (revision.status !== ApprovalStatus.PENDING) {
      throw new AppException(
        DormsErrorCode.DORM_REVISION_NOT_PENDING,
        'Bu talep zaten sonuçlandı',
        HttpStatus.CONFLICT,
      );
    }
    return revision;
  }

  private async revisionDto(id: string): Promise<DormRevisionDto> {
    const row = await this.prisma.dormRevision.findUniqueOrThrow({
      where: { id },
      include: { ...revisionInclude, dorm: { include: dormInclude } },
    });
    return toDormRevisionDto(row);
  }

  /** Talebi gönderen ve yurdun diğer yetkilileri */
  private async recipients(dormId: string, authorId: string | null): Promise<string[]> {
    const managers = await this.dorms.managerIds(dormId);
    return [...new Set([...(authorId ? [authorId] : []), ...managers])];
  }

  private async assertPlaceFree(placeId: string | null, dormId?: string): Promise<void> {
    if (!placeId) return;
    const place = await this.prisma.place.findFirst({
      where: { id: placeId, deletedAt: null },
      select: { id: true },
    });
    if (!place) {
      throw new AppException(
        DormsErrorCode.DORM_PLACE_NOT_FOUND,
        'Haritadaki nokta bulunamadı',
        HttpStatus.NOT_FOUND,
      );
    }
    const other = await this.prisma.dorm.findFirst({
      where: { placeId, ...(dormId ? { id: { not: dormId } } : {}) },
      select: { name: true },
    });
    if (other) {
      throw new AppException(
        DormsErrorCode.DORM_PLACE_TAKEN,
        `Bu nokta zaten bir yurda bağlı: ${other.name}`,
        HttpStatus.CONFLICT,
      );
    }
  }

  private async revokeIfNoLongerManager(userIds: string[], actorId: string): Promise<void> {
    for (const userId of userIds) {
      const stillManages = await this.prisma.dormManager.count({ where: { userId } });
      if (stillManages === 0) await this.roles.revoke(userId, Role.DORM_MANAGER, actorId);
    }
  }

  private async uniqueName<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppException(
          DormsErrorCode.DORM_NAME_TAKEN,
          'Bu adla bir yurt zaten var',
          HttpStatus.CONFLICT,
        );
      }
      throw error;
    }
  }
}
