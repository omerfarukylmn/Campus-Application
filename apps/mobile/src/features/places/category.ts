import {
  Banknote,
  BedDouble,
  Bus,
  Dumbbell,
  GraduationCap,
  HeartPulse,
  Library,
  type LucideIcon,
  MapPin,
  Utensils,
} from 'lucide-react-native';
import type { Tone } from '@/components/ui';
import type { PlaceCategory } from './api';

/** Katmanların simgesi ve rengi — Tasarım: m3.tsx → placeKinds. Sahibi: Üye 4 */
export const PLACE_CATEGORY_STYLE: Record<PlaceCategory, { icon: LucideIcon; tone: Tone }> = {
  FACULTY: { icon: GraduationCap, tone: 'primary' },
  LIBRARY: { icon: Library, tone: 'tertiary' },
  FOOD: { icon: Utensils, tone: 'warning' },
  TRANSIT: { icon: Bus, tone: 'success' },
  ATM: { icon: Banknote, tone: 'tertiary' },
  HEALTH: { icon: HeartPulse, tone: 'danger' },
  SPORTS: { icon: Dumbbell, tone: 'primary' },
  DORM: { icon: BedDouble, tone: 'neutral' },
  OTHER: { icon: MapPin, tone: 'neutral' },
};
