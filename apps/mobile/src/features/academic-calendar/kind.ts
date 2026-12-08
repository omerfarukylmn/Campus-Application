import type { AcademicEventKind } from '@kampus/shared';
import {
  BookOpen,
  CalendarClock,
  ClipboardList,
  FileText,
  GraduationCap,
  ListPlus,
  type LucideIcon,
  PartyPopper,
  PenLine,
  RotateCcw,
} from 'lucide-react-native';
import type { Tone } from '@/components/ui';

/** Takvim kaydının simgesi ve rengi (liste, kart ve yönetim ekranında aynı) */
export const ACADEMIC_KIND_STYLE: Record<AcademicEventKind, { icon: LucideIcon; tone: Tone }> = {
  TERM: { icon: BookOpen, tone: 'primary' },
  REGISTRATION: { icon: ClipboardList, tone: 'tertiary' },
  ADD_DROP: { icon: ListPlus, tone: 'tertiary' },
  MIDTERM: { icon: PenLine, tone: 'warning' },
  MAKEUP: { icon: PenLine, tone: 'warning' },
  FINAL: { icon: GraduationCap, tone: 'danger' },
  RESIT: { icon: RotateCcw, tone: 'warning' },
  SINGLE_COURSE: { icon: FileText, tone: 'warning' },
  HOLIDAY: { icon: PartyPopper, tone: 'success' },
  OTHER: { icon: CalendarClock, tone: 'neutral' },
};

/** Resmi takvimin yayımlandığı sayfa (kaynak bağlantısı) */
export const ACADEMIC_CALENDAR_SOURCE_URL =
  'https://www.firat.edu.tr/tr/document?file_category_id=66&menu_id=406';
