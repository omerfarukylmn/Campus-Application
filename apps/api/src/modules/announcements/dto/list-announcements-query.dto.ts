import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/index.js';
import type { AnnouncementCategory } from '../../../generated/prisma/enums.js';
import {
  ANNOUNCEMENT_CATEGORIES,
  ANNOUNCEMENT_STATUSES,
  type AnnouncementStatus,
} from './announcement.dto.js';

export class ListAnnouncementsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ANNOUNCEMENT_CATEGORIES, enumName: 'AnnouncementCategory' })
  @IsOptional()
  @IsIn(ANNOUNCEMENT_CATEGORIES)
  category?: AnnouncementCategory;
}

export class AdminListAnnouncementsQueryDto extends ListAnnouncementsQueryDto {
  @ApiPropertyOptional({ description: 'Başlık, birim veya metinde ara' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(60)
  search?: string;

  @ApiPropertyOptional({ enum: ANNOUNCEMENT_STATUSES, enumName: 'AnnouncementStatus' })
  @IsOptional()
  @IsIn(ANNOUNCEMENT_STATUSES)
  status?: AnnouncementStatus;
}
