import { HttpStatus, Injectable } from '@nestjs/common';
import { foldSearchText, type PlaceCategory } from '@kampus/shared';
import { AppException, AuditService, Paginated } from '../../common/index.js';
import type { Place, Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  type AdminListPlacesQueryDto,
  type CreatePlaceDto,
  type PlaceAdminDto,
  placeAdminInclude,
  toPlaceAdminDto,
  type UpdatePlaceDto,
} from './dto/place-admin.dto.js';
import {
  type ListPlacesQueryDto,
  type PlaceDto,
  type PlaceSummaryDto,
  toPlaceDto,
  toPlaceSummaryDto,
} from './dto/place.dto.js';
import { PlacesErrorCode } from './places.errors.js';

/** Türlerin Türkçe adları (arama alt yazısı, panel) */
export const PLACE_CATEGORY_LABELS: Record<PlaceCategory, string> = {
  FACULTY: 'Fakülte',
  LIBRARY: 'Kütüphane',
  FOOD: 'Yemek',
  TRANSIT: 'Ulaşım',
  ATM: 'ATM',
  HEALTH: 'Sağlık',
  SPORTS: 'Spor',
  DORM: 'Yurt',
  OTHER: 'Diğer',
};

/** Uygulamada görünen mekan: silinmemiş ve aktif */
export const activePlaceWhere = {
  deletedAt: null,
  isActive: true,
} satisfies Prisma.PlaceWhereInput;

/** Haritada en fazla bu kadar işaret döner (kampüs için fazlasıyla yeter) */
const MAP_LIMIT = 500;

const placeSearchText = (p: Pick<Place, 'name' | 'locationHint' | 'description' | 'category'>) =>
  foldSearchText(
    `${p.name} ${p.locationHint ?? ''} ${PLACE_CATEGORY_LABELS[p.category]} ${p.description}`,
  );

export const placeNotFound = () =>
  new AppException(PlacesErrorCode.PLACE_NOT_FOUND, 'Mekan bulunamadı', HttpStatus.NOT_FOUND);

/**
 * Harita noktaları. Sahibi: Üye 4
 * Uygulama bütün aktif noktaları tek seferde alır ve türüne göre katmanlara ayırır; mesafe ve
 * yürüme süresi telefonda kullanıcının konumuyla hesaplanır (packages/shared → distanceMeters).
 */
@Injectable()
export class PlacesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(query: ListPlacesQueryDto): Promise<PlaceSummaryDto[]> {
    const rows = await this.prisma.place.findMany({
      where: {
        ...activePlaceWhere,
        ...(query.category ? { category: query.category } : {}),
        ...(query.search ? { searchText: { contains: foldSearchText(query.search) } } : {}),
      },
      orderBy: { name: 'asc' },
      take: MAP_LIMIT,
    });
    return rows.map(toPlaceSummaryDto);
  }

  async findOne(id: string): Promise<PlaceDto> {
    const place = await this.prisma.place.findFirst({ where: { id, ...activePlaceWhere } });
    if (!place) throw placeNotFound();
    const stops = await this.prisma.tourStop.findMany({
      where: { placeId: id, tour: { deletedAt: null, isPublished: true } },
      select: { tour: { select: { id: true, title: true } } },
      orderBy: { tour: { sortOrder: 'asc' } },
    });
    return toPlaceDto(
      place,
      stops.map((s) => s.tour),
    );
  }

  /**
   * Başka modüllerin (ör. etkinlik konumu) bağladığı noktanın aktif olduğunu denetler.
   * Bulunamazsa 404 PLACE_NOT_FOUND.
   */
  async getActiveOrThrow(id: string): Promise<{ id: string; name: string }> {
    const place = await this.prisma.place.findFirst({
      where: { id, ...activePlaceWhere },
      select: { id: true, name: true },
    });
    if (!place) throw placeNotFound();
    return place;
  }

  /** Arama: aktif mekanlar, ada göre */
  async search(query: string, limit: number): Promise<{ total: number; items: Place[] }> {
    const where: Prisma.PlaceWhereInput = {
      ...activePlaceWhere,
      searchText: { contains: foldSearchText(query) },
    };
    const [total, items] = await Promise.all([
      this.prisma.place.count({ where }),
      this.prisma.place.findMany({ where, orderBy: { name: 'asc' }, take: limit }),
    ]);
    return { total, items };
  }

  // ---------------------------------------------------------------- panel

  async adminList(query: AdminListPlacesQueryDto): Promise<Paginated<PlaceAdminDto>> {
    const where: Prisma.PlaceWhereInput = {
      deletedAt: null,
      ...(query.category ? { category: query.category } : {}),
      ...(query.active !== undefined ? { isActive: query.active } : {}),
      ...(query.search ? { searchText: { contains: foldSearchText(query.search) } } : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.place.findMany({
        where,
        include: placeAdminInclude,
        orderBy: [{ category: 'asc' }, { name: 'asc' }],
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.place.count({ where }),
    ]);
    return Paginated.of(rows.map(toPlaceAdminDto), total, query);
  }

  async create(dto: CreatePlaceDto, actorId: string): Promise<PlaceAdminDto> {
    const data = {
      ...dto,
      description: dto.description ?? '',
      locationHint: dto.locationHint ?? null,
    };
    const created = await this.prisma.place.create({
      data: { ...data, searchText: placeSearchText(data) },
      include: placeAdminInclude,
    });
    await this.audit.log({
      actorId,
      action: 'places.create',
      targetType: 'PLACE',
      targetId: created.id,
    });
    return toPlaceAdminDto(created);
  }

  async update(id: string, dto: UpdatePlaceDto, actorId: string): Promise<PlaceAdminDto> {
    const place = await this.prisma.place.findFirst({ where: { id, deletedAt: null } });
    if (!place) throw placeNotFound();
    const next = { ...place, ...dto };
    const updated = await this.prisma.place.update({
      where: { id },
      data: { ...dto, searchText: placeSearchText(next) },
      include: placeAdminInclude,
    });
    await this.audit.log({
      actorId,
      action: 'places.update',
      targetType: 'PLACE',
      targetId: id,
    });
    return toPlaceAdminDto(updated);
  }

  /** Bir turun durağıysa silinemez (önce turdan çıkarılır); pasife alınabilir */
  async remove(id: string, actorId: string): Promise<void> {
    const place = await this.prisma.place.findFirst({ where: { id, deletedAt: null } });
    if (!place) throw placeNotFound();
    const inTours = await this.prisma.tourStop.count({
      where: { placeId: id, tour: { deletedAt: null } },
    });
    if (inTours > 0) {
      throw new AppException(
        PlacesErrorCode.PLACE_IN_TOUR,
        'Bu mekan bir turun durağı; önce turdan çıkarın veya pasife alın',
        HttpStatus.CONFLICT,
      );
    }
    await this.prisma.place.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.audit.log({
      actorId,
      action: 'places.delete',
      targetType: 'PLACE',
      targetId: id,
    });
  }
}
