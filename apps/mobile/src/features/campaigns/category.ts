import {
  Clapperboard,
  Coffee,
  Dumbbell,
  type LucideIcon,
  PenTool,
  Scissors,
  Store,
} from 'lucide-react-native';
import type { BusinessCategory } from './api';

/** İşletme türlerinin sırası ve simgeleri — Sahibi: Üye 5 */
export const BUSINESS_CATEGORY_ICON: Record<BusinessCategory, LucideIcon> = {
  FOOD: Coffee,
  STATIONERY: PenTool,
  SPORTS: Dumbbell,
  ENTERTAINMENT: Clapperboard,
  SERVICES: Scissors,
  OTHER: Store,
};
