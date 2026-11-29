import {
  Briefcase,
  Building2,
  Bus,
  GraduationCap,
  type LucideIcon,
  Utensils,
} from 'lucide-react-native';
import type { Tone } from '@/components/ui';
import type { AnnouncementCategory } from './api';

/** Kategori sırası (süzgeç çipleri) ve her kategorinin simgesi ile rengi */
export const ANNOUNCEMENT_CATEGORIES: AnnouncementCategory[] = [
  'ACADEMIC',
  'CAMPUS',
  'DINING',
  'CAREER',
  'TRANSPORT',
];

export const CATEGORY_STYLE: Record<AnnouncementCategory, { icon: LucideIcon; tone: Tone }> = {
  ACADEMIC: { icon: GraduationCap, tone: 'danger' },
  CAMPUS: { icon: Building2, tone: 'primary' },
  DINING: { icon: Utensils, tone: 'warning' },
  CAREER: { icon: Briefcase, tone: 'success' },
  TRANSPORT: { icon: Bus, tone: 'tertiary' },
};
