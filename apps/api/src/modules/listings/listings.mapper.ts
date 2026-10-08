import type { ListingStatus } from '@kampus/shared';
import type { Listing, Prisma } from '../../generated/prisma/client.js';
import type { ListingAdminDto } from './dto/listing-admin.dto.js';
import type {
  ListingContactDto,
  ListingDto,
  ListingOwnerDto,
  ListingSummaryDto,
  MyListingDto,
} from './dto/listing.dto.js';

/** İlanlar — DTO dönüşümleri ve durum hesabı. Sahibi: Üye 7 */

/** Herkese görünen ilan: silinmemiş, kaldırılmamış, kapanmamış, süresi dolmamış */
export const activeListingWhere = (now: Date) =>
  ({
    deletedAt: null,
    hiddenAt: null,
    closedAt: null,
    expiresAt: { gt: now },
  }) satisfies Prisma.ListingWhereInput;

export function statusOf(
  listing: Pick<Listing, 'hiddenAt' | 'closedAt' | 'expiresAt'>,
  now: Date,
): ListingStatus {
  if (listing.hiddenAt) return 'REMOVED';
  if (listing.closedAt) return 'CLOSED';
  if (listing.expiresAt <= now) return 'EXPIRED';
  return 'ACTIVE';
}

/** Durum süzgeci (panel) */
export function statusWhere(status: ListingStatus, now: Date): Prisma.ListingWhereInput {
  switch (status) {
    case 'ACTIVE':
      return activeListingWhere(now);
    case 'CLOSED':
      return { hiddenAt: null, closedAt: { not: null } };
    case 'EXPIRED':
      return { hiddenAt: null, closedAt: null, expiresAt: { lte: now } };
    case 'REMOVED':
      return { hiddenAt: { not: null } };
  }
}

export function toListingSummaryDto(listing: Listing, saved: boolean): ListingSummaryDto {
  return {
    id: listing.id,
    kind: listing.kind,
    title: listing.title,
    priceKurus: listing.priceKurus,
    condition: listing.condition,
    lostType: listing.lostType,
    roommateGender: listing.roommateGender,
    location: listing.location,
    coverUrl: listing.photos[0] ?? null,
    publishedAt: listing.publishedAt.toISOString(),
    saved,
  };
}

export const listingOwnerInclude = {
  owner: {
    select: {
      id: true,
      fullName: true,
      email: true,
      profile: {
        select: { avatarUrl: true, classYear: true, department: { select: { name: true } } },
      },
    },
  },
} satisfies Prisma.ListingInclude;
export type ListingWithOwner = Prisma.ListingGetPayload<{ include: typeof listingOwnerInclude }>;

export function contactOf(listing: ListingWithOwner): ListingContactDto {
  return {
    method: listing.contactMethod,
    phone: listing.contactMethod === 'EMAIL' ? null : listing.contactPhone,
    email: listing.contactMethod === 'EMAIL' ? listing.owner.email : null,
  };
}

export function toListingDto(
  listing: ListingWithOwner,
  ctx: { now: Date; saved: boolean; viewerId?: string; activeListingCount: number },
): ListingDto {
  const isMine = ctx.viewerId === listing.ownerId;
  const owner: ListingOwnerDto = {
    id: listing.owner.id,
    fullName: listing.owner.fullName,
    avatarUrl: listing.owner.profile?.avatarUrl ?? null,
    department: listing.owner.profile?.department?.name ?? null,
    classYear: listing.owner.profile?.classYear ?? null,
    activeListingCount: ctx.activeListingCount,
  };
  return {
    ...toListingSummaryDto(listing, ctx.saved),
    description: listing.description,
    photos: listing.photos,
    viewCount: listing.viewCount,
    status: statusOf(listing, ctx.now),
    expiresAt: listing.expiresAt.toISOString(),
    closedAt: listing.closedAt?.toISOString() ?? null,
    owner,
    contact: ctx.viewerId ? contactOf(listing) : null,
    isMine,
    hiddenReason: isMine ? listing.hiddenReason : null,
  };
}

export function toMyListingDto(listing: Listing, now: Date): MyListingDto {
  return {
    ...toListingSummaryDto(listing, false),
    status: statusOf(listing, now),
    viewCount: listing.viewCount,
    expiresAt: listing.expiresAt.toISOString(),
    closedAt: listing.closedAt?.toISOString() ?? null,
    hiddenReason: listing.hiddenReason,
  };
}

export function toListingAdminDto(
  listing: ListingWithOwner,
  ctx: { now: Date; openReportCount: number },
): ListingAdminDto {
  return {
    ...toListingSummaryDto(listing, false),
    description: listing.description,
    photos: listing.photos,
    status: statusOf(listing, ctx.now),
    viewCount: listing.viewCount,
    owner: { id: listing.owner.id, fullName: listing.owner.fullName, email: listing.owner.email },
    contact: contactOf(listing),
    openReportCount: ctx.openReportCount,
    hiddenReason: listing.hiddenReason,
    autoHidden: listing.hiddenAt !== null && listing.hiddenById === null,
    expiresAt: listing.expiresAt.toISOString(),
    closedAt: listing.closedAt?.toISOString() ?? null,
    createdAt: listing.createdAt.toISOString(),
  };
}
