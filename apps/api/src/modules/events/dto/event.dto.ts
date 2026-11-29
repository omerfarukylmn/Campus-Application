import { ApiProperty } from '@nestjs/swagger';
import type { AuthUser } from '../../../common/index.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { ApprovalStatus, EventCategory } from '../../../generated/prisma/enums.js';
import {
  communityInclude,
  CommunitySummaryDto,
  toCommunitySummaryDto,
} from '../../communities/dto/community.dto.js';

export const EVENT_CATEGORIES = Object.values(EventCategory);
const APPROVAL_STATUSES = Object.values(ApprovalStatus);
const NOBODY = '00000000-0000-0000-0000-000000000000';

const mine = (viewerId?: string) => ({
  where: { userId: viewerId ?? NOBODY },
  select: { userId: true },
});

/** Listelerde: topluluğun adı ve izleyenin katılıp katılmadığı */
export function eventListInclude(viewerId?: string) {
  return {
    community: { select: { id: true, name: true, logoUrl: true } },
    attendees: mine(viewerId),
  } satisfies Prisma.EventInclude;
}

/** Detayda: topluluğun takipçi sayısı, izleyenin takip/yönetici durumu ve haritadaki nokta da gelir */
export function eventDetailInclude(viewerId?: string) {
  return {
    community: { include: communityInclude(viewerId) },
    attendees: mine(viewerId),
    place: {
      select: { id: true, name: true, lat: true, lng: true, isActive: true, deletedAt: true },
    },
  } satisfies Prisma.EventInclude;
}

export type EventListRecord = Prisma.EventGetPayload<{
  include: ReturnType<typeof eventListInclude>;
}>;
export type EventDetailRecord = Prisma.EventGetPayload<{
  include: ReturnType<typeof eventDetailInclude>;
}>;

export class EventCommunityDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'IEEE Fırat' })
  name: string;

  @ApiProperty({ type: String, nullable: true })
  logoUrl: string | null;
}

/** Bütün etkinlik yanıtlarının ortak alanları */
export class EventBaseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Yapay Zekâ ve Kariyer Söyleşisi' })
  title: string;

  @ApiProperty({ enum: EVENT_CATEGORIES, enumName: 'EventCategory' })
  category: EventCategory;

  @ApiProperty({ format: 'date-time' })
  startsAt: string;

  @ApiProperty({ format: 'date-time' })
  endsAt: string;

  @ApiProperty({ example: 'Mühendislik Fak. Amfi 2' })
  location: string;

  @ApiProperty({ type: String, nullable: true })
  coverUrl: string | null;

  @ApiProperty({ type: Number, nullable: true, description: 'Boşsa kontenjan yok', example: 250 })
  capacity: number | null;

  @ApiProperty({ type: Number, nullable: true, description: 'Kuruş; boşsa ücretsiz' })
  priceKurus: number | null;

  @ApiProperty({ example: 186 })
  attendeeCount: number;

  @ApiProperty({ description: 'Giriş yapan kullanıcı katılıyor mu' })
  attending: boolean;

  @ApiProperty({ enum: APPROVAL_STATUSES, enumName: 'ApprovalStatus' })
  status: ApprovalStatus;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  cancelledAt: string | null;
}

export class EventSummaryDto extends EventBaseDto {
  @ApiProperty({ type: EventCommunityDto })
  community: EventCommunityDto;
}

/** Etkinliğin haritadaki noktası */
export class EventPlaceDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Mühendislik Fakültesi' })
  name: string;

  @ApiProperty({ example: 38.6748 })
  lat: number;

  @ApiProperty({ example: 39.2225 })
  lng: number;
}

export class EventDto extends EventBaseDto {
  @ApiProperty()
  description: string;

  @ApiProperty({ type: EventPlaceDto, nullable: true, description: 'Seçilmediyse boş' })
  place: EventPlaceDto | null;

  @ApiProperty({ type: CommunitySummaryDto })
  community: CommunitySummaryDto;

  @ApiProperty({ type: String, nullable: true })
  cancelReason: string | null;

  @ApiProperty({ description: 'Giriş yapan kullanıcı bu etkinliği yönetebilir mi' })
  canManage: boolean;

  @ApiProperty({ type: String, nullable: true, description: 'Yalnızca yöneticiye döner' })
  rejectReason: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  submittedAt: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  reviewedAt: string | null;
}

/** "Etkinliklerimiz" listesi (yönetici) */
export class ManagedEventDto extends EventSummaryDto {
  @ApiProperty({ type: String, nullable: true })
  rejectReason: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  submittedAt: string | null;
}

export class AttendanceDto {
  @ApiProperty()
  attending: boolean;

  @ApiProperty({ example: 187 })
  attendeeCount: number;
}

type EventRow = Prisma.EventGetPayload<object> & { attendees: { userId: string }[] };

function toEventBase(event: EventRow): EventBaseDto {
  return {
    id: event.id,
    title: event.title,
    category: event.category,
    startsAt: event.startsAt.toISOString(),
    endsAt: event.endsAt.toISOString(),
    location: event.location,
    coverUrl: event.coverUrl,
    capacity: event.capacity,
    priceKurus: event.priceKurus,
    attendeeCount: event.attendeeCount,
    attending: event.attendees.length > 0,
    status: event.status,
    cancelledAt: event.cancelledAt?.toISOString() ?? null,
  };
}

export function toEventSummaryDto(event: EventListRecord): EventSummaryDto {
  return { ...toEventBase(event), community: event.community };
}

export function toManagedEventDto(event: EventListRecord): ManagedEventDto {
  return {
    ...toEventSummaryDto(event),
    rejectReason: event.rejectReason,
    submittedAt: event.submittedAt?.toISOString() ?? null,
  };
}

export function toEventDto(
  event: EventDetailRecord,
  viewer: AuthUser | undefined,
  canManage: boolean,
): EventDto {
  return {
    ...toEventBase(event),
    description: event.description,
    place:
      event.place && event.place.isActive && !event.place.deletedAt
        ? { id: event.place.id, name: event.place.name, lat: event.place.lat, lng: event.place.lng }
        : null,
    community: toCommunitySummaryDto(event.community, viewer),
    cancelReason: event.cancelReason,
    canManage,
    rejectReason: canManage ? event.rejectReason : null,
    submittedAt: canManage ? (event.submittedAt?.toISOString() ?? null) : null,
    reviewedAt: canManage ? (event.reviewedAt?.toISOString() ?? null) : null,
  };
}
