import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  REPORT_REASONS,
  REPORT_RULES,
  REPORT_TARGETS,
  type ReportReason,
  type ReportTargetType,
} from '@kampus/shared';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/index.js';
import { ReportStatus } from '../../../generated/prisma/enums.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
export const REPORT_STATUSES = Object.values(ReportStatus);

export class CreateReportDto {
  @ApiProperty({ enum: REPORT_TARGETS, enumName: 'ReportTargetType' })
  @IsIn(REPORT_TARGETS)
  targetType: ReportTargetType;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  targetId: string;

  @ApiProperty({ enum: REPORT_REASONS, enumName: 'ReportReason' })
  @IsIn(REPORT_REASONS)
  reason: ReportReason;

  @ApiPropertyOptional({
    maxLength: REPORT_RULES.NOTE_MAX,
    description: `"Diğer" seçildiyse en az ${REPORT_RULES.OTHER_NOTE_MIN} karakter`,
  })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(REPORT_RULES.NOTE_MAX)
  note?: string;
}

export class AdminListReportsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: REPORT_STATUSES, enumName: 'ReportStatus', default: 'OPEN' })
  @IsOptional()
  @IsIn(REPORT_STATUSES)
  status?: ReportStatus;

  @ApiPropertyOptional({ enum: REPORT_TARGETS, enumName: 'ReportTargetType' })
  @IsOptional()
  @IsIn(REPORT_TARGETS)
  targetType?: ReportTargetType;
}

export class ReportTargetParamsDto {
  @ApiProperty({ enum: REPORT_TARGETS, enumName: 'ReportTargetType' })
  @IsIn(REPORT_TARGETS)
  targetType: ReportTargetType;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  targetId: string;
}

/** İçeriği kaldırma gerekçesi: yazara bildirimle gider */
export class HideTargetDto {
  @ApiProperty({ minLength: REPORT_RULES.REASON_MIN, maxLength: REPORT_RULES.REASON_MAX })
  @Transform(trim)
  @IsString()
  @MinLength(REPORT_RULES.REASON_MIN)
  @MaxLength(REPORT_RULES.REASON_MAX)
  reason: string;
}

export class DismissReportsDto {
  @ApiPropertyOptional({ maxLength: REPORT_RULES.REASON_MAX, description: 'Moderatörün notu' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(REPORT_RULES.REASON_MAX)
  note?: string;
}
