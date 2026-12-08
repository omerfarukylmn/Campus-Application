import type { AcademicEventKind, AcademicTerm } from '@kampus/shared';

export const KIND_LABEL: Record<AcademicEventKind, string> = {
  TERM: 'Ders dönemi',
  REGISTRATION: 'Ders kaydı',
  ADD_DROP: 'Ekle-bırak',
  MIDTERM: 'Ara sınav',
  MAKEUP: 'Mazeret sınavı',
  FINAL: 'Final',
  RESIT: 'Bütünleme',
  SINGLE_COURSE: 'Tek ders sınavı',
  HOLIDAY: 'Resmi tatil',
  OTHER: 'Diğer',
};

export const KIND_COLOR: Record<AcademicEventKind, string> = {
  TERM: 'blue',
  REGISTRATION: 'purple',
  ADD_DROP: 'purple',
  MIDTERM: 'orange',
  MAKEUP: 'orange',
  FINAL: 'red',
  RESIT: 'volcano',
  SINGLE_COURSE: 'gold',
  HOLIDAY: 'green',
  OTHER: 'default',
};

export const TERM_LABEL: Record<AcademicTerm, string> = {
  FALL: 'Güz',
  SPRING: 'Bahar',
  SUMMER: 'Yaz okulu',
};
