import { ApiProperty } from '@nestjs/swagger';
import { LISTING_STATUSES, type ListingStatus } from '@kampus/shared';
import { ListingContactDto, ListingSummaryDto } from './listing.dto.js';

export class ListingAdminOwnerDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  fullName: string;

  @ApiProperty()
  email: string;
}

/** Panel → İlanlar satırı ve ayrıntısı */
export class ListingAdminDto extends ListingSummaryDto {
  @ApiProperty()
  description: string;

  @ApiProperty({ type: String, isArray: true })
  photos: string[];

  @ApiProperty({ enum: LISTING_STATUSES, enumName: 'ListingStatus' })
  status: ListingStatus;

  @ApiProperty()
  viewCount: number;

  @ApiProperty({ type: ListingAdminOwnerDto })
  owner: ListingAdminOwnerDto;

  @ApiProperty({ type: ListingContactDto })
  contact: ListingContactDto;

  @ApiProperty({ description: 'Açık şikayet sayısı' })
  openReportCount: number;

  @ApiProperty({ type: String, nullable: true })
  hiddenReason: string | null;

  @ApiProperty({ description: 'Şikayet eşiğiyle kendiliğinden gizlendi (karar bekliyor)' })
  autoHidden: boolean;

  @ApiProperty({ format: 'date-time' })
  expiresAt: string;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  closedAt: string | null;

  @ApiProperty({ format: 'date-time' })
  createdAt: string;
}
