import { HttpStatus, Injectable } from '@nestjs/common';
import { foldSearchText, Role, routeMeters, TOUR_RULES, walkingMinutes } from '@kampus/shared';
import { AppException, type AuthUser, AuditService, Paginated } from '../../common/index.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { toPlaceSummaryDto } from '../places/dto/place.dto.js';
import type {
  AdminListToursQueryDto,
  CreateTourDto,
  TourAdminDto,
  TourStopInputDto,
  UpdateTourDto,
} from './dto/tour-admin.dto.js';
import type { TourDto, TourSummaryDto } from './dto/tour.dto.js';
import { ToursErrorCode } from './tours.errors.js';

/** Uygulamada görünen tur: silinmemiş ve yayında */
export const publishedTourWhere = {
  deletedAt: null,
  isPublished: true,
} satisfies Prisma.TourWhereInput;

const tourInclude = {
  stops: { include: { place: true }, orderBy: { position: 'asc' } },
} satisfies Prisma.TourInclude;

type TourRecord = Prisma.TourGetPayload<{ include: typeof tourInclude }>;
type StopRecord = TourRecord['stops'][number];

const placeVisible = (stop: StopRecord) => stop.place.deletedAt === null && stop.place.isActive;

const tourSearchText = (t: { title: string; summary: string; description: string }) =>
  foldSearchText(`${t.title} ${t.summary} ${t.description}`);

export const tourNotFound = () =>
  new AppException(ToursErrorCode.TOUR_NOT_FOUND, 'Tur bulunamadı', HttpStatus.NOT_FOUND);

const invalidStops = (message: string) =>
  new AppException(ToursErrorCode.TOUR_INVALID_STOPS, message, HttpStatus.BAD_REQUEST);

/** Duraklar arası mesafe ve süre (girilmediyse yürüme + durak başına birkaç dakika) */
export function tourStats(
  stops: { place: { lat: number; lng: number } }[],
  durationMinutes: number | null,
): { distanceMeters: number; minutes: number } {
  const distance = routeMeters(stops.map((s) => s.place));
  const minutes =
    durationMinutes ??
    (stops.length === 0
      ? 0
      : walkingMinutes(distance) + stops.length * TOUR_RULES.MINUTES_PER_STOP);
  return { distanceMeters: distance, minutes };
}

/**
 * Kampüs turları. Sahibi: Üye 4
 * Admin durakları harita noktalarından seçer ve sıralar. Uygulamada yalnızca yayındaki turlar ve
 * aktif noktalardaki duraklar görünür; mesafe ve süre duraklardan hesaplanır.
 */
@Injectable()
export class ToursService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(): Promise<TourSummaryDto[]> {
    const rows = await this.prisma.tour.findMany({
      where: publishedTourWhere,
      include: tourInclude,
      orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }, { title: 'asc' }],
    });
    return rows.map((row) => this.toSummary(row));
  }

  /** Yayında değilse yalnızca admin görür (önizleme) */
  async findOne(id: string, viewer?: AuthUser): Promise<TourDto> {
    const row = await this.prisma.tour.findFirst({
      where: { id, deletedAt: null },
      include: tourInclude,
    });
    const isAdmin = viewer?.roles.includes(Role.ADMIN) ?? false;
    if (!row || (!row.isPublished && !isAdmin)) throw tourNotFound();
    const stops = row.stops.filter(placeVisible);
    return {
      ...this.toSummary(row),
      description: row.description,
      stops: stops.map((stop, i) => ({
        position: i + 1,
        note: stop.note,
        place: toPlaceSummaryDto(stop.place),
      })),
    };
  }

  async search(query: string, limit: number) {
    const where: Prisma.TourWhereInput = {
      ...publishedTourWhere,
      searchText: { contains: foldSearchText(query) },
    };
    const [total, rows] = await Promise.all([
      this.prisma.tour.count({ where }),
      this.prisma.tour.findMany({
        where,
        include: tourInclude,
        orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
        take: limit,
      }),
    ]);
    return { total, items: rows.map((row) => this.toSummary(row)) };
  }

  // ---------------------------------------------------------------- panel

  async adminList(query: AdminListToursQueryDto): Promise<Paginated<TourAdminDto>> {
    const where: Prisma.TourWhereInput = {
      deletedAt: null,
      ...(query.search ? { searchText: { contains: foldSearchText(query.search) } } : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.tour.findMany({
        where,
        include: tourInclude,
        orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.tour.count({ where }),
    ]);
    return Paginated.of(
      rows.map((row) => this.toAdmin(row)),
      total,
      query,
    );
  }

  async create(dto: CreateTourDto, actorId: string): Promise<TourAdminDto> {
    const stops = dto.stops ?? [];
    await this.assertStops(stops, dto.isPublished ?? false);
    const text = {
      title: dto.title,
      summary: dto.summary ?? '',
      description: dto.description ?? '',
    };
    const { stops: _ignored, ...fields } = dto;
    const created = await this.prisma.tour.create({
      data: {
        ...fields,
        ...text,
        searchText: tourSearchText(text),
        stops: {
          create: stops.map((s, i) => ({
            placeId: s.placeId,
            position: i + 1,
            note: s.note ?? '',
          })),
        },
      },
      include: tourInclude,
    });
    await this.audit.log({
      actorId,
      action: 'tours.create',
      targetType: 'TOUR',
      targetId: created.id,
    });
    return this.toAdmin(created);
  }

  async update(id: string, dto: UpdateTourDto, actorId: string): Promise<TourAdminDto> {
    const tour = await this.prisma.tour.findFirst({
      where: { id, deletedAt: null },
      include: tourInclude,
    });
    if (!tour) throw tourNotFound();
    const publishing = dto.isPublished ?? tour.isPublished;
    const stops: TourStopInputDto[] =
      dto.stops ?? tour.stops.map((s) => ({ placeId: s.placeId, note: s.note }));
    await this.assertStops(stops, publishing);
    const { stops: newStops, ...fields } = dto;
    const next = { ...tour, ...fields };
    const updated = await this.prisma.$transaction(async (tx) => {
      if (newStops) {
        await tx.tourStop.deleteMany({ where: { tourId: id } });
        await tx.tourStop.createMany({
          data: newStops.map((s, i) => ({
            tourId: id,
            placeId: s.placeId,
            position: i + 1,
            note: s.note ?? '',
          })),
        });
      }
      return tx.tour.update({
        where: { id },
        data: { ...fields, searchText: tourSearchText(next) },
        include: tourInclude,
      });
    });
    await this.audit.log({ actorId, action: 'tours.update', targetType: 'TOUR', targetId: id });
    return this.toAdmin(updated);
  }

  async remove(id: string, actorId: string): Promise<void> {
    const tour = await this.prisma.tour.findFirst({ where: { id, deletedAt: null } });
    if (!tour) throw tourNotFound();
    await this.prisma.tour.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.audit.log({ actorId, action: 'tours.delete', targetType: 'TOUR', targetId: id });
  }

  /** Aynı nokta iki kez olmaz, noktalar var olmalı; yayındaki turda en az 2 aktif durak */
  private async assertStops(stops: TourStopInputDto[], publishing: boolean): Promise<void> {
    const ids = stops.map((s) => s.placeId);
    if (new Set(ids).size !== ids.length) {
      throw invalidStops('Aynı nokta turda iki kez durak olamaz');
    }
    const places = await this.prisma.place.findMany({
      where: { id: { in: ids }, deletedAt: null },
      select: { id: true, isActive: true },
    });
    if (places.length !== ids.length) throw invalidStops('Seçilen noktalardan biri bulunamadı');
    if (publishing && places.filter((p) => p.isActive).length < TOUR_RULES.STOPS_MIN) {
      throw invalidStops(`Yayımlamak için en az ${TOUR_RULES.STOPS_MIN} aktif durak gerekli`);
    }
  }

  private toSummary(row: TourRecord): TourSummaryDto {
    const stops = row.stops.filter(placeVisible);
    const stats = tourStats(stops, row.durationMinutes);
    return {
      id: row.id,
      title: row.title,
      summary: row.summary,
      coverUrl: row.coverUrl,
      isFeatured: row.isFeatured,
      stopCount: stops.length,
      distanceMeters: stats.distanceMeters,
      durationMinutes: stats.minutes,
    };
  }

  private toAdmin(row: TourRecord): TourAdminDto {
    const stats = tourStats(row.stops.filter(placeVisible), row.durationMinutes);
    return {
      id: row.id,
      title: row.title,
      summary: row.summary,
      description: row.description,
      coverUrl: row.coverUrl,
      durationMinutes: row.durationMinutes,
      effectiveMinutes: stats.minutes,
      distanceMeters: stats.distanceMeters,
      isFeatured: row.isFeatured,
      isPublished: row.isPublished,
      sortOrder: row.sortOrder,
      stops: row.stops.map((stop) => ({
        position: stop.position,
        note: stop.note,
        place: toPlaceSummaryDto(stop.place),
        placeActive: placeVisible(stop),
      })),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
