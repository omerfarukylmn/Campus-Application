import {
  Coffee,
  Drama,
  type LucideIcon,
  Mic,
  Mountain,
  Music,
  Sparkles,
  Trophy,
  Wrench,
} from 'lucide-react-native';
import type { EventCategory } from './api';

/** Süzgeç çiplerinin sırası */
export const EVENT_CATEGORIES: EventCategory[] = [
  'CONCERT',
  'TALK',
  'SPORTS',
  'TRIP',
  'WORKSHOP',
  'THEATER',
  'SOCIAL',
  'OTHER',
];

export const EVENT_CATEGORY_ICON: Record<EventCategory, LucideIcon> = {
  CONCERT: Music,
  TALK: Mic,
  SPORTS: Trophy,
  TRIP: Mountain,
  WORKSHOP: Wrench,
  THEATER: Drama,
  SOCIAL: Coffee,
  OTHER: Sparkles,
};
