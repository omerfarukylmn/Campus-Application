import { CAMPUS_CENTER, distanceMeters, type PriceRange, priceRangeOf } from '@kampus/shared';
import type { KykTariff, Prisma } from '../../generated/prisma/client.js';
import type { RatingSummary } from '../comments/comments.service.js';
import type {
  DormAdminDto,
  DormEditableSnapshotDto,
  DormRevisionDto,
} from './dto/dorm-admin.dto.js';
import type {
  DormDto,
  DormRoomDto,
  DormSummaryDto,
  KykTariffDto,
  KykTierPriceDto,
} from './dto/dorm.dto.js';

/** Yurtlar — DTO dönüşümleri ve fiyat hesabı. Sahibi: Üye 6 */

export const dormInclude = {
  rooms: { orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] },
} satisfies Prisma.DormInclude;
export type DormRecord = Prisma.DormGetPayload<{ include: typeof dormInclude }>;

export const activeDormWhere = { deletedAt: null, isActive: true } satisfies Prisma.DormWhereInput;

export function toKykTariffDto(row: KykTariff): KykTariffDto {
  const tiers = (Array.isArray(row.tiers) ? (row.tiers as unknown as KykTierPriceDto[]) : [])
    .filter((t) => typeof t?.tier === 'number' && typeof t?.priceKurus === 'number')
    .sort((a, b) => a.tier - b.tier);
  return {
    period: row.period,
    source: row.source,
    isOfficial: row.isOfficial,
    note: row.note,
    tiers,
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Yurdun aylık fiyat aralığı: KYK'da tariften (tipi biliniyorsa o tip), özelde odalardan */
export function priceOf(
  dorm: Pick<DormRecord, 'type' | 'kykTier' | 'rooms'>,
  tariff: KykTariffDto | null,
): { range: PriceRange | null; unofficial: boolean } {
  if (dorm.type === 'KYK') {
    if (!tariff || tariff.tiers.length === 0) return { range: null, unofficial: false };
    const own = dorm.kykTier ? tariff.tiers.find((t) => t.tier === dorm.kykTier) : undefined;
    const prices = own ? [own.priceKurus] : tariff.tiers.map((t) => t.priceKurus);
    return { range: priceRangeOf(prices), unofficial: !tariff.isOfficial };
  }
  return { range: priceRangeOf(dorm.rooms.map((r) => r.priceKurus)), unofficial: false };
}

export function toDormRoomDto(room: DormRecord['rooms'][number]): DormRoomDto {
  return {
    id: room.id,
    name: room.name,
    description: room.description,
    capacity: room.capacity,
    priceKurus: room.priceKurus,
    isAvailable: room.isAvailable,
  };
}

export interface DormViewContext {
  tariff: KykTariffDto | null;
  ratings: Map<string, RatingSummary>;
  savedIds: Set<string>;
}

export function toDormSummaryDto(dorm: DormRecord, ctx: DormViewContext): DormSummaryDto {
  const { range, unofficial } = priceOf(dorm, ctx.tariff);
  const rating = ctx.ratings.get(dorm.id);
  return {
    id: dorm.id,
    name: dorm.name,
    type: dorm.type,
    gender: dorm.gender,
    address: dorm.address,
    lat: dorm.lat,
    lng: dorm.lng,
    distanceMeters: Math.round(distanceMeters(CAMPUS_CENTER, dorm)),
    coverUrl: dorm.photos[0] ?? null,
    price: range,
    priceUnofficial: range !== null && unofficial,
    pricesUpdatedAt:
      dorm.type === 'KYK' && ctx.tariff
        ? ctx.tariff.updatedAt
        : (dorm.pricesUpdatedAt?.toISOString() ?? null),
    hasVacancy: dorm.hasVacancy,
    rating: rating?.average ?? null,
    ratingCount: rating?.ratingCount ?? 0,
    saved: ctx.savedIds.has(dorm.id),
  };
}

export function toDormDto(dorm: DormRecord, ctx: DormViewContext, canManage: boolean): DormDto {
  return {
    ...toDormSummaryDto(dorm, ctx),
    description: dorm.description,
    phone: dorm.phone,
    email: dorm.email,
    website: dorm.website,
    capacity: dorm.capacity,
    amenities: dorm.amenities,
    photos: dorm.photos,
    kykTier: dorm.kykTier,
    priceNote: dorm.priceNote,
    priceSource: dorm.type === 'KYK' && ctx.tariff ? ctx.tariff.source : dorm.priceSource,
    rooms: dorm.rooms.map(toDormRoomDto),
    kykTariff: dorm.type === 'KYK' ? ctx.tariff : null,
    placeId: dorm.placeId,
    canManage,
  };
}

/** Yurdun yetkilinin değiştirebildiği bilgileri (talep karşılaştırması için) */
export function snapshotOf(dorm: DormRecord): DormEditableSnapshotDto {
  return {
    description: dorm.description,
    phone: dorm.phone,
    email: dorm.email,
    website: dorm.website,
    amenities: dorm.amenities,
    priceNote: dorm.priceNote,
    hasVacancy: dorm.hasVacancy,
    photos: dorm.photos,
    rooms: dorm.rooms.map(toDormRoomDto),
  };
}

/** Veritabanındaki talep JSON'unu güvenle okur (eksik alan boş kabul edilir) */
export function readSnapshot(value: Prisma.JsonValue): DormEditableSnapshotDto {
  const v = (value && typeof value === 'object' && !Array.isArray(value) ? value : {}) as Record<
    string,
    unknown
  >;
  const str = (x: unknown) => (typeof x === 'string' ? x : null);
  const rooms = Array.isArray(v.rooms) ? (v.rooms as Record<string, unknown>[]) : [];
  return {
    description: str(v.description) ?? '',
    phone: str(v.phone),
    email: str(v.email),
    website: str(v.website),
    amenities: Array.isArray(v.amenities) ? v.amenities.filter((a) => typeof a === 'string') : [],
    priceNote: str(v.priceNote),
    hasVacancy: typeof v.hasVacancy === 'boolean' ? v.hasVacancy : null,
    photos: Array.isArray(v.photos) ? v.photos.filter((p) => typeof p === 'string') : [],
    rooms: rooms.map((r) => ({
      id: str(r.id) ?? '',
      name: str(r.name) ?? '',
      description: str(r.description) ?? '',
      capacity: typeof r.capacity === 'number' ? r.capacity : null,
      priceKurus: typeof r.priceKurus === 'number' ? r.priceKurus : null,
      isAvailable: typeof r.isAvailable === 'boolean' ? r.isAvailable : null,
    })),
  };
}

// ---------------------------------------------------------------- güncelleme talepleri

export const revisionInclude = {
  author: { select: { id: true, fullName: true, email: true } },
} satisfies Prisma.DormRevisionInclude;

export type RevisionRow = Prisma.DormRevisionGetPayload<{ include: typeof revisionInclude }> & {
  dorm: DormRecord;
};

export function toDormRevisionDto(row: RevisionRow): DormRevisionDto {
  return {
    id: row.id,
    dormId: row.dormId,
    dormName: row.dorm.name,
    dormType: row.dorm.type,
    dormGender: row.dorm.gender,
    status: row.status as DormRevisionDto['status'],
    changes: readSnapshot(row.changes),
    current: snapshotOf(row.dorm),
    author: row.author,
    rejectReason: row.rejectReason,
    createdAt: row.createdAt.toISOString(),
    reviewedAt: row.reviewedAt?.toISOString() ?? null,
  };
}

// ---------------------------------------------------------------- panel

export const dormAdminInclude = {
  ...dormInclude,
  managers: {
    orderBy: { createdAt: 'asc' },
    include: { user: { select: { id: true, fullName: true, email: true } } },
  },
  revisions: { where: { status: 'PENDING' }, select: { id: true }, take: 1 },
} satisfies Prisma.DormInclude;
export type DormAdminRecord = Prisma.DormGetPayload<{ include: typeof dormAdminInclude }>;

export function toDormAdminDto(dorm: DormAdminRecord, ctx: DormViewContext): DormAdminDto {
  return {
    ...toDormDto(dorm, ctx, true),
    isActive: dorm.isActive,
    managers: dorm.managers.map((m) => m.user),
    pendingRevisionId: dorm.revisions[0]?.id ?? null,
    createdAt: dorm.createdAt.toISOString(),
    updatedAt: dorm.updatedAt.toISOString(),
  };
}
