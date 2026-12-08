import { ApiProperty } from '@nestjs/swagger';
import {
  ACADEMIC_EVENT_KINDS,
  ACADEMIC_TERMS,
  type AcademicEventKind,
  type AcademicTerm,
} from '@kampus/shared';
import type { AcademicEvent } from '../../../generated/prisma/client.js';

export class AcademicEventDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: '2026-2027' })
  academicYear: string;

  @ApiProperty({ enum: ACADEMIC_TERMS, enumName: 'AcademicTerm', nullable: true, type: String })
  term: AcademicTerm | null;

  @ApiProperty({ enum: ACADEMIC_EVENT_KINDS, enumName: 'AcademicEventKind' })
  kind: AcademicEventKind;

  @ApiProperty({ example: 'Final sınavları' })
  title: string;

  @ApiProperty({ example: '2027-01-04', description: 'İlk gün (İstanbul takvimi)' })
  startDate: string;

  @ApiProperty({ example: '2027-01-17', description: 'Son gün (tek günlükse başlangıçla aynı)' })
  endDate: string;

  @ApiProperty({ description: 'Günleri bölümler belirler; ekranda "tahmini" yazar' })
  estimated: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '13. ve 14. haftalarda, bölümlerin belirlediği günlerde',
  })
  note: string | null;
}

export class AcademicCalendarDto {
  @ApiProperty({ example: '2026-2027', description: 'Gösterilen akademik yıl' })
  academicYear: string;

  @ApiProperty({
    type: [String],
    example: ['2026-2027'],
    description: 'Takvimi olan yıllar (yeniden eskiye)',
  })
  years: string[];

  @ApiProperty({ type: [AcademicEventDto], description: 'Başlangıç tarihine göre sıralı' })
  events: AcademicEventDto[];
}

const ymd = (date: Date) => date.toISOString().slice(0, 10);

export const toAcademicEventDto = (row: AcademicEvent): AcademicEventDto => ({
  id: row.id,
  academicYear: row.academicYear,
  term: row.term,
  kind: row.kind,
  title: row.title,
  startDate: ymd(row.startDate),
  endDate: ymd(row.endDate),
  estimated: row.estimated,
  note: row.note,
});
