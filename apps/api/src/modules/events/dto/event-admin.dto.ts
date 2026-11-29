import { ApiProperty } from '@nestjs/swagger';
import type { Prisma } from '../../../generated/prisma/client.js';
import { EventBaseDto, EventCommunityDto } from './event.dto.js';

export const eventAdminInclude = {
  community: { select: { id: true, name: true, logoUrl: true } },
  createdBy: { select: { id: true, fullName: true, email: true } },
  attendees: {
    where: { userId: '00000000-0000-0000-0000-000000000000' },
    select: { userId: true },
  },
} satisfies Prisma.EventInclude;

export type EventAdminRecord = Prisma.EventGetPayload<{ include: typeof eventAdminInclude }>;

export class EventCreatorDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  fullName: string;

  @ApiProperty()
  email: string;
}

/** Onay kuyruğunda ve paneldeki etkinlik listesinde dönen etkinlik */
export class EventAdminDto extends EventBaseDto {
  @ApiProperty({ type: EventCommunityDto })
  community: EventCommunityDto;

  @ApiProperty()
  description: string;

  @ApiProperty({ type: EventCreatorDto, nullable: true })
  createdBy: EventCreatorDto | null;

  @ApiProperty({ type: String, nullable: true })
  rejectReason: string | null;

  @ApiProperty({ type: String, nullable: true })
  cancelReason: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  submittedAt: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  reviewedAt: string | null;
}

export function toEventAdminDto(event: EventAdminRecord): EventAdminDto {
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
    attending: false,
    status: event.status,
    cancelledAt: event.cancelledAt?.toISOString() ?? null,
    community: event.community,
    description: event.description,
    createdBy: event.createdBy,
    rejectReason: event.rejectReason,
    cancelReason: event.cancelReason,
    submittedAt: event.submittedAt?.toISOString() ?? null,
    reviewedAt: event.reviewedAt?.toISOString() ?? null,
  };
}
