import { HttpStatus, Injectable, type OnModuleInit } from '@nestjs/common';
import { foldSearchText, overlapsBand, Role } from '@kampus/shared';
import {
  AppException,
  type AuthUser,
  Paginated,
  UserLifecycleService,
} from '../../common/index.js';
import type { Dorm, Prisma } from '../../generated/prisma/client.js';
import { ApprovalStatus } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CommentsService } from '../comments/comments.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { DormsErrorCode } from './dorms.errors.js';
import {
  activeDormWhere,
  dormInclude,
  type DormRecord,
  type DormViewContext,
  revisionInclude,
  snapshotOf,
  toDormDto,
  toDormRevisionDto,
  toDormSummaryDto,
  toKykTariffDto,
} from './dorms.mapper.js';
import type {
  DormEditableSnapshotDto,
  DormManageDto,
  DormRevisionDto,
  ManagedDormDto,
} from './dto/dorm-admin.dto.js';
import type { DormRoomInputDto, SubmitDormRevisionDto } from './dto/dorm-input.dto.js';
import type {
  DormDto,
  DormSavedDto,
  DormSummaryDto,
  KykTariffDto,
  ListDormsQueryDto,
} from './dto/dorm.dto.js';

export const dormNotFound = () =>
  new AppException(DormsErrorCode.DORM_NOT_FOUND, 'Yurt bulunamadı', HttpStatus.NOT_FOUND);

export const dormSearchText = (d: Pick<Dorm, 'name' | 'address'>) =>
  foldSearchText(`${d.name} ${d.address ?? ''}`);

/** KYK'da ücret tariften gelir: oda tiplerine fiyat yazılmaz */
export function roomsCreateData(
  type: Dorm['type'],
  rooms: readonly Pick<
    DormRoomInputDto,
    'name' | 'description' | 'capacity' | 'priceKurus' | 'isAvailable'
  >[],
): Prisma.DormRoomCreateManyDormInput[] {
  return rooms.map((room, index) => ({
    name: room.name,
    description: room.description ?? '',
    capacity: room.capacity ?? null,
    priceKurus: type === 'KYK' ? null : (room.priceKurus ?? null),
    isAvailable: room.isAvailable ?? null,
    sortOrder: index,
  }));
}

/** Talep ile yurdun şu anki bilgileri aynı mı? (oda kimlikleri karşılaştırılmaz) */
export function sameSnapshot(a: DormEditableSnapshotDto, b: DormEditableSnapshotDto): boolean {
  const plain = (s: DormEditableSnapshotDto) =>
    JSON.stringify({
      ...s,
      amenities: [...s.amenities].sort(),
      rooms: s.rooms.map(({ id: _id, ...room }) => room),
    });
  return plain(a) === plain(b);
}

/**
 * Yurtlar — öğrenci ve yurt yetkilisi tarafı. Sahibi: Üye 6
 * Yurt sayısı az (Elazığ'da birkaç düzine) olduğundan liste bütün aktif yurtları okuyup fiyat
 * süzgecini, sıralamayı ve sayfalamayı bellekte yapar: KYK fiyatı tariften hesaplandığı için
 * veritabanında süzülemez.
 */
@Injectable()
export class DormsService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly comments: CommentsService,
    private readonly lifecycle: UserLifecycleService,
    private readonly notifications: NotificationsService,
  ) {}

  onModuleInit(): void {
    this.lifecycle.onUserDeleted(async (userId) => {
      await this.prisma.dormManager.deleteMany({ where: { userId } });
    });
  }

  async tariff(): Promise<KykTariffDto | null> {
    const row = await this.prisma.kykTariff.findUnique({ where: { id: 1 } });
    return row ? toKykTariffDto(row) : null;
  }

  async canManage(viewer: AuthUser | undefined, dormId: string): Promise<boolean> {
    if (!viewer) return false;
    if (viewer.roles.includes(Role.ADMIN)) return true;
    const count = await this.prisma.dormManager.count({ where: { dormId, userId: viewer.id } });
    return count > 0;
  }

  async managerIds(dormId: string): Promise<string[]> {
    const rows = await this.prisma.dormManager.findMany({
      where: { dormId },
      select: { userId: true },
    });
    return rows.map((r) => r.userId);
  }

  async list(query: ListDormsQueryDto, viewer?: AuthUser): Promise<Paginated<DormSummaryDto>> {
    if (query.saved && !viewer) return Paginated.of([], 0, query);
    const where: Prisma.DormWhereInput = {
      ...activeDormWhere,
      ...(query.type ? { type: query.type } : {}),
      ...(query.gender ? { gender: query.gender } : {}),
      ...(query.placeId ? { placeId: query.placeId } : {}),
      ...(query.search ? { searchText: { contains: foldSearchText(query.search) } } : {}),
      ...(query.saved && viewer ? { saves: { some: { userId: viewer.id } } } : {}),
    };
    const rows = await this.prisma.dorm.findMany({ where, include: dormInclude });
    const ctx = await this.viewContext(
      rows.map((r) => r.id),
      viewer,
    );
    let items = rows.map((row) => toDormSummaryDto(row, ctx));
    if (query.price) {
      const band = query.price;
      items = items.filter((item) => overlapsBand(item.price, band));
    }
    items.sort(
      query.order === 'price'
        ? (a, b) =>
            (a.price?.minKurus ?? Number.MAX_SAFE_INTEGER) -
              (b.price?.minKurus ?? Number.MAX_SAFE_INTEGER) || a.distanceMeters - b.distanceMeters
        : (a, b) => a.distanceMeters - b.distanceMeters || a.name.localeCompare(b.name, 'tr'),
    );
    return Paginated.of(items.slice(query.skip, query.skip + query.limit), items.length, query);
  }

  /** Pasif yurdu yalnızca yetkilisi ve yönetici görür */
  async findOne(id: string, viewer?: AuthUser): Promise<DormDto> {
    const dorm = await this.prisma.dorm.findFirst({
      where: { id, deletedAt: null },
      include: dormInclude,
    });
    if (!dorm) throw dormNotFound();
    const canManage = await this.canManage(viewer, id);
    if (!dorm.isActive && !canManage) throw dormNotFound();
    return toDormDto(dorm, await this.viewContext([id], viewer), canManage);
  }

  async setSaved(id: string, saved: boolean, viewer: AuthUser): Promise<DormSavedDto> {
    const dorm = await this.prisma.dorm.findFirst({ where: { id, ...activeDormWhere } });
    if (!dorm) throw dormNotFound();
    if (saved) {
      await this.prisma.savedDorm.upsert({
        where: { userId_dormId: { userId: viewer.id, dormId: id } },
        create: { userId: viewer.id, dormId: id },
        update: {},
      });
    } else {
      await this.prisma.savedDorm.deleteMany({ where: { userId: viewer.id, dormId: id } });
    }
    return { saved };
  }

  /** Arama: aktif yurtlar, ada göre */
  async search(query: string, limit: number): Promise<{ total: number; items: DormRecord[] }> {
    const where: Prisma.DormWhereInput = {
      ...activeDormWhere,
      searchText: { contains: foldSearchText(query) },
    };
    const [total, items] = await Promise.all([
      this.prisma.dorm.count({ where }),
      this.prisma.dorm.findMany({
        where,
        include: dormInclude,
        orderBy: { name: 'asc' },
        take: limit,
      }),
    ]);
    return { total, items };
  }

  // ---------------------------------------------------------------- yurt yetkilisi

  /** Profil → Yurtlarım */
  async managed(viewer: AuthUser): Promise<ManagedDormDto[]> {
    const rows = await this.prisma.dorm.findMany({
      where: { deletedAt: null, managers: { some: { userId: viewer.id } } },
      include: { revisions: { orderBy: { updatedAt: 'desc' }, take: 1, select: { status: true } } },
      orderBy: { name: 'asc' },
    });
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      type: row.type,
      gender: row.gender,
      lastRevisionStatus: (row.revisions[0]?.status ??
        null) as ManagedDormDto['lastRevisionStatus'],
      pricesUpdatedAt: row.pricesUpdatedAt?.toISOString() ?? null,
    }));
  }

  /** Güncelleme ekranı: şu anki bilgiler + son talep (bekliyor / onaylandı / reddedildi) */
  async manage(id: string, viewer: AuthUser): Promise<DormManageDto> {
    const dorm = await this.manageableOrThrow(id, viewer);
    const revision = await this.prisma.dormRevision.findFirst({
      where: { dormId: id },
      include: revisionInclude,
      orderBy: { updatedAt: 'desc' },
    });
    return {
      id: dorm.id,
      name: dorm.name,
      type: dorm.type,
      gender: dorm.gender,
      current: snapshotOf(dorm),
      latestRevision: revision ? toDormRevisionDto({ ...revision, dorm }) : null,
    };
  }

  /**
   * Güncelleme talebi: gönderilmeyen alanlar yurdun şu anki bilgisiyle doldurulur ve talebin
   * tamamı saklanır. Bekleyen talep varsa onun yerine geçer (yurt başına tek bekleyen talep).
   */
  async submitRevision(
    id: string,
    dto: SubmitDormRevisionDto,
    viewer: AuthUser,
  ): Promise<DormRevisionDto> {
    const dorm = await this.manageableOrThrow(id, viewer);
    const current = snapshotOf(dorm);
    const defined = Object.fromEntries(
      Object.entries(dto).filter(([, value]) => value !== undefined),
    ) as Partial<SubmitDormRevisionDto>;
    const changes: DormEditableSnapshotDto = {
      ...current,
      ...defined,
      amenities: defined.amenities ?? current.amenities,
      photos: defined.photos ?? current.photos,
      description: defined.description ?? current.description,
      rooms: defined.rooms
        ? roomsCreateData(dorm.type, defined.rooms).map((room) => ({
            id: '',
            name: room.name,
            description: room.description ?? '',
            capacity: room.capacity ?? null,
            priceKurus: room.priceKurus ?? null,
            isAvailable: room.isAvailable ?? null,
          }))
        : current.rooms,
    };
    if (sameSnapshot(changes, current)) {
      throw new AppException(
        DormsErrorCode.DORM_REVISION_NO_CHANGES,
        'Değişiklik yok; göndermeden önce bir bilgiyi güncelleyin',
        HttpStatus.BAD_REQUEST,
      );
    }
    const json = changes as unknown as Prisma.InputJsonValue;
    const pending = await this.prisma.dormRevision.findFirst({
      where: { dormId: id, status: ApprovalStatus.PENDING },
    });
    const revision = pending
      ? await this.prisma.dormRevision.update({
          where: { id: pending.id },
          data: { changes: json, authorId: viewer.id },
          include: revisionInclude,
        })
      : await this.prisma.dormRevision.create({
          data: { dormId: id, authorId: viewer.id, changes: json },
          include: revisionInclude,
        });
    await this.notifications.notifyReviewers(
      {
        title: 'Onay bekleyen yurt güncellemesi',
        body: `${dorm.name}: bilgi ve fiyat güncellemesi`,
        route: '/admin/approvals',
      },
      viewer.id,
    );
    return toDormRevisionDto({ ...revision, dorm });
  }

  // ---------------------------------------------------------------- yardımcılar

  async viewContext(ids: string[], viewer?: AuthUser): Promise<DormViewContext> {
    const [tariff, ratings, saved] = await Promise.all([
      this.tariff(),
      this.comments.summaries('DORM', ids),
      viewer && ids.length > 0
        ? this.prisma.savedDorm.findMany({
            where: { userId: viewer.id, dormId: { in: ids } },
            select: { dormId: true },
          })
        : Promise.resolve([]),
    ]);
    return { tariff, ratings, savedIds: new Set(saved.map((s) => s.dormId)) };
  }

  private async manageableOrThrow(id: string, viewer: AuthUser): Promise<DormRecord> {
    const dorm = await this.prisma.dorm.findFirst({
      where: { id, deletedAt: null },
      include: dormInclude,
    });
    if (!dorm) throw dormNotFound();
    if (!(await this.canManage(viewer, id))) {
      throw new AppException(
        DormsErrorCode.DORM_FORBIDDEN,
        'Bu yurdu yönetme yetkin yok',
        HttpStatus.FORBIDDEN,
      );
    }
    return dorm;
  }
}
