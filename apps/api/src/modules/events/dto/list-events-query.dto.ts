import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/index.js';
import type { ApprovalStatus, EventCategory } from '../../../generated/prisma/enums.js';
import { EVENT_CATEGORIES } from './event.dto.js';

export const EVENT_RANGES = ['today', 'week', 'weekend', 'month'] as const;
export type EventRange = (typeof EVENT_RANGES)[number];
export const EVENT_SCOPES = ['upcoming', 'past'] as const;
export type EventScope = (typeof EVENT_SCOPES)[number];

export class ListEventsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: EVENT_CATEGORIES, enumName: 'EventCategory' })
  @IsOptional()
  @IsIn(EVENT_CATEGORIES)
  category?: EventCategory;

  @ApiPropertyOptional({ enum: EVENT_RANGES, description: 'İstanbul saatine göre tarih aralığı' })
  @IsOptional()
  @IsIn(EVENT_RANGES)
  range?: EventRange;

  @ApiPropertyOptional({ format: 'uuid', description: 'Yalnızca bu topluluğun etkinlikleri' })
  @IsOptional()
  @IsUUID()
  communityId?: string;

  @ApiPropertyOptional({ enum: EVENT_SCOPES, default: 'upcoming' })
  @IsOptional()
  @IsIn(EVENT_SCOPES)
  scope?: EventScope;
}

export class JoinedEventsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: EVENT_SCOPES, default: 'upcoming' })
  @IsOptional()
  @IsIn(EVENT_SCOPES)
  scope?: EventScope;
}

export class ManagedEventsQueryDto extends PaginationQueryDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  communityId: string;
}

export class AttendeesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Ad veya bölümde ara' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(60)
  search?: string;
}

const STATUSES = ['DRAFT', 'PENDING', 'APPROVED', 'REJECTED'] as const;

export class AdminListEventsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: STATUSES, enumName: 'ApprovalStatus' })
  @IsOptional()
  @IsIn(STATUSES)
  status?: ApprovalStatus;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  communityId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(60)
  search?: string;
}
