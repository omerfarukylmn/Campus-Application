import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  ACADEMIC_CALENDAR_RULES,
  ACADEMIC_EVENT_KINDS,
  ACADEMIC_TERMS,
  type AcademicEventKind,
  type AcademicTerm,
  ISO_DATE_PATTERN,
} from '@kampus/shared';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
/** Boş yazı null olur (alanı temizlemek için) */
const trimOrNull = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || null : value;

export class CreateAcademicEventDto {
  @ApiProperty({ example: '2026-2027' })
  @Matches(ACADEMIC_CALENDAR_RULES.YEAR_PATTERN, {
    message: 'Akademik yıl 2026-2027 biçiminde olmalı',
  })
  academicYear: string;

  @ApiPropertyOptional({
    enum: ACADEMIC_TERMS,
    enumName: 'AcademicTerm',
    nullable: true,
    type: String,
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsIn(ACADEMIC_TERMS)
  term?: AcademicTerm | null;

  @ApiProperty({ enum: ACADEMIC_EVENT_KINDS, enumName: 'AcademicEventKind' })
  @IsIn(ACADEMIC_EVENT_KINDS)
  kind: AcademicEventKind;

  @ApiProperty({ example: 'Final sınavları', minLength: 3, maxLength: 80 })
  @Transform(trim)
  @IsString()
  @Length(ACADEMIC_CALENDAR_RULES.TITLE_MIN, ACADEMIC_CALENDAR_RULES.TITLE_MAX)
  title: string;

  @ApiProperty({ example: '2027-01-04' })
  @Matches(ISO_DATE_PATTERN, { message: 'Tarih 2027-01-04 biçiminde olmalı' })
  startDate: string;

  @ApiProperty({ example: '2027-01-17' })
  @Matches(ISO_DATE_PATTERN, { message: 'Tarih 2027-01-17 biçiminde olmalı' })
  endDate: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  estimated?: boolean;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 200 })
  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(ACADEMIC_CALENDAR_RULES.NOTE_MAX)
  note?: string | null;
}

export class UpdateAcademicEventDto extends PartialType(CreateAcademicEventDto) {}

export class AcademicCalendarQueryDto {
  @ApiPropertyOptional({ example: '2026-2027', description: 'Verilmezse bugünün akademik yılı' })
  @IsOptional()
  @Matches(ACADEMIC_CALENDAR_RULES.YEAR_PATTERN, {
    message: 'Akademik yıl 2026-2027 biçiminde olmalı',
  })
  year?: string;
}
