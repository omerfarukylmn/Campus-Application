import { ApiProperty } from '@nestjs/swagger';
import {
  REPORT_REASONS,
  REPORT_TARGETS,
  type ReportReason,
  type ReportTargetType,
} from '@kampus/shared';
import type { ReportStatus } from '../../../generated/prisma/enums.js';
import type { ReportTargetPreview } from '../report-targets.registry.js';
import { REPORT_STATUSES } from './report-input.dto.js';

const TARGET_STATES = ['VISIBLE', 'HIDDEN', 'DELETED'] as const;

export class ReportReceiptDto {
  @ApiProperty({ description: 'Bu içeriği daha önce şikayet etmiştin; yeni kayıt açılmadı' })
  alreadyReported: boolean;
}

export class ReportPreviewDto {
  @ApiProperty({ example: 'Yapay Zekâ ve Kariyer Söyleşisi' })
  title: string;

  @ApiProperty()
  body: string;

  @ApiProperty({ type: Number, nullable: true })
  rating: number | null;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  authorId: string | null;

  @ApiProperty({ type: String, nullable: true })
  authorName: string | null;

  @ApiProperty({ type: String, nullable: true, example: '/events/3f1c…' })
  route: string | null;

  @ApiProperty({ enum: TARGET_STATES, enumName: 'ReportTargetState' })
  state: (typeof TARGET_STATES)[number];

  @ApiProperty({ description: 'Şikayet eşiğini geçip kendiliğinden gizlendi' })
  autoHidden: boolean;

  @ApiProperty({ type: String, nullable: true })
  hiddenReason: string | null;

  @ApiProperty({ format: 'date-time' })
  createdAt: string;
}

export class ReasonCountDto {
  @ApiProperty({ enum: REPORT_REASONS, enumName: 'ReportReason' })
  reason: ReportReason;

  @ApiProperty()
  count: number;
}

/** Moderasyon kuyruğunda bir satır: aynı içeriğe gelen şikayetler tek satırda */
export class ReportGroupDto {
  @ApiProperty({ enum: REPORT_TARGETS, enumName: 'ReportTargetType' })
  targetType: ReportTargetType;

  @ApiProperty({ format: 'uuid' })
  targetId: string;

  @ApiProperty({ enum: REPORT_STATUSES, enumName: 'ReportStatus' })
  status: ReportStatus;

  @ApiProperty({ description: 'Bu durumdaki şikayet sayısı' })
  reportCount: number;

  @ApiProperty({ type: [ReasonCountDto] })
  reasons: ReasonCountDto[];

  @ApiProperty({ format: 'date-time' })
  firstReportedAt: string;

  @ApiProperty({ format: 'date-time' })
  lastReportedAt: string;

  @ApiProperty({ type: ReportPreviewDto, nullable: true })
  preview: ReportPreviewDto | null;
}

/** Tek şikayet; şikayet edenin kimliği moderatöre gösterilmez */
export class ReportItemDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ enum: REPORT_REASONS, enumName: 'ReportReason' })
  reason: ReportReason;

  @ApiProperty({ type: String, nullable: true })
  note: string | null;

  @ApiProperty({ enum: REPORT_STATUSES, enumName: 'ReportStatus' })
  status: ReportStatus;

  @ApiProperty({ format: 'date-time' })
  createdAt: string;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  resolvedAt: string | null;

  @ApiProperty({ type: String, nullable: true })
  resolution: string | null;
}

export class ReportDetailDto {
  @ApiProperty({ enum: REPORT_TARGETS, enumName: 'ReportTargetType' })
  targetType: ReportTargetType;

  @ApiProperty({ format: 'uuid' })
  targetId: string;

  @ApiProperty({ type: ReportPreviewDto, nullable: true })
  preview: ReportPreviewDto | null;

  @ApiProperty({ description: 'İnceleme bekleyen şikayet sayısı' })
  openCount: number;

  @ApiProperty({ type: [ReportItemDto] })
  reports: ReportItemDto[];
}

export function toReportPreviewDto(preview: ReportTargetPreview): ReportPreviewDto {
  return { ...preview, createdAt: preview.createdAt.toISOString() };
}
