import { ApiProperty } from '@nestjs/swagger';
import { CAMPAIGN_RULES } from '@kampus/shared';
import type { Business, Campaign, Prisma } from '../../../generated/prisma/client.js';
import { ApprovalStatus } from '../../../generated/prisma/enums.js';
import {
  BusinessDto,
  BusinessSummaryDto,
  toBusinessDto,
  toBusinessSummaryDto,
} from './business.dto.js';

const APPROVAL_STATUSES = Object.values(ApprovalStatus);
const DAY = 24 * 60 * 60 * 1000;

/** Bütün kampanya yanıtlarının ortak alanları */
export class CampaignBaseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Tüm sıcak içeceklerde' })
  title: string;

  @ApiProperty({ example: '%20' })
  discountLabel: string;

  @ApiProperty({ type: String, nullable: true })
  coverUrl: string | null;

  @ApiProperty({ format: 'date-time' })
  startsAt: string;

  @ApiProperty({ format: 'date-time' })
  endsAt: string;

  @ApiProperty({ description: `Bitişine ${CAMPAIGN_RULES.ENDING_SOON_DAYS} günden az kaldı` })
  endingSoon: boolean;
}

export class CampaignSummaryDto extends CampaignBaseDto {
  @ApiProperty({ type: BusinessSummaryDto })
  business: BusinessSummaryDto;
}

export class CampaignDto extends CampaignBaseDto {
  @ApiProperty()
  description: string;

  @ApiProperty({ type: [String], example: ['Geçerli öğrenci kimliği göstermek zorunludur.'] })
  conditions: string[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'FIRAT20',
    description: 'Yalnızca giriş yapana döner; boşsa öğrenci kimliği yeterli',
  })
  code: string | null;

  @ApiProperty({ description: 'Kod var ama misafir olduğu için gizlendi' })
  codeHidden: boolean;

  @ApiProperty({ enum: APPROVAL_STATUSES, enumName: 'ApprovalStatus' })
  status: ApprovalStatus;

  @ApiProperty({ description: 'Süresi doldu (veya işletme erken bitirdi)' })
  ended: boolean;

  @ApiProperty({ description: 'Onaylı ama henüz başlamadı' })
  upcoming: boolean;

  @ApiProperty({ description: 'Giriş yapan bu kampanyayı yönetebilir mi' })
  canManage: boolean;

  @ApiProperty({ type: String, nullable: true, description: 'Yalnızca yöneticiye döner' })
  rejectReason: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  submittedAt: string | null;

  @ApiProperty({ type: BusinessDto })
  business: BusinessDto;

  @ApiProperty({ description: 'Giriş yapan "Hatırlat" dedi mi' })
  reminding: boolean;
}

/** "Hatırlat" sonucu: hangi bildirimlerin geleceği */
export class ReminderDto {
  @ApiProperty()
  reminding: boolean;

  @ApiProperty({ description: 'Kampanya başlayınca bildirim gelecek' })
  startReminder: boolean;

  @ApiProperty({ description: 'Bitmesine bir gün kala bildirim gelecek' })
  endReminder: boolean;
}

/** İşletme sahibinin listesi: bütün durumlar */
export class ManagedCampaignDto extends CampaignSummaryDto {
  @ApiProperty({ enum: APPROVAL_STATUSES, enumName: 'ApprovalStatus' })
  status: ApprovalStatus;

  @ApiProperty({ type: String, nullable: true })
  rejectReason: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  submittedAt: string | null;
}

export class CampaignCreatorDto {
  @ApiProperty()
  fullName: string;

  @ApiProperty()
  email: string;
}

export class CampaignAdminDto extends ManagedCampaignDto {
  @ApiProperty()
  description: string;

  @ApiProperty({ type: [String] })
  conditions: string[];

  @ApiProperty({ type: String, nullable: true })
  code: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  reviewedAt: string | null;

  @ApiProperty({ type: CampaignCreatorDto, nullable: true })
  createdBy: CampaignCreatorDto | null;
}

export const campaignAdminInclude = {
  business: true,
  createdBy: { select: { fullName: true, email: true } },
} satisfies Prisma.CampaignInclude;

type CampaignWithBusiness = Campaign & { business: Business };

function toCampaignBase(row: Campaign, now: Date): CampaignBaseDto {
  return {
    id: row.id,
    title: row.title,
    discountLabel: row.discountLabel,
    coverUrl: row.coverUrl,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt.toISOString(),
    endingSoon:
      row.endsAt > now &&
      row.endsAt.getTime() - now.getTime() < CAMPAIGN_RULES.ENDING_SOON_DAYS * DAY,
  };
}

export function toCampaignSummaryDto(
  row: CampaignWithBusiness,
  now = new Date(),
): CampaignSummaryDto {
  return { ...toCampaignBase(row, now), business: toBusinessSummaryDto(row.business) };
}

export function toManagedCampaignDto(row: CampaignWithBusiness): ManagedCampaignDto {
  return {
    ...toCampaignSummaryDto(row),
    status: row.status,
    rejectReason: row.rejectReason,
    submittedAt: row.submittedAt?.toISOString() ?? null,
  };
}

export function toCampaignDto(
  row: CampaignWithBusiness,
  options: { signedIn: boolean; canManage: boolean; reminding?: boolean; now?: Date },
): CampaignDto {
  const now = options.now ?? new Date();
  return {
    ...toCampaignBase(row, now),
    description: row.description,
    conditions: row.conditions,
    code: options.signedIn ? row.code : null,
    codeHidden: !options.signedIn && row.code !== null,
    status: row.status,
    ended: row.endsAt <= now,
    upcoming: row.startsAt > now,
    canManage: options.canManage,
    rejectReason: options.canManage ? row.rejectReason : null,
    submittedAt: row.submittedAt?.toISOString() ?? null,
    business: toBusinessDto(row.business, options.canManage),
    reminding: options.reminding ?? false,
  };
}

export function toCampaignAdminDto(
  row: Prisma.CampaignGetPayload<{ include: typeof campaignAdminInclude }>,
): CampaignAdminDto {
  return {
    ...toManagedCampaignDto(row),
    description: row.description,
    conditions: row.conditions,
    code: row.code,
    reviewedAt: row.reviewedAt?.toISOString() ?? null,
    createdBy: row.createdBy,
  };
}
