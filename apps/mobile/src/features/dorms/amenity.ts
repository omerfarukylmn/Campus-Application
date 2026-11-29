import type { DormAmenity } from '@kampus/shared';
import {
  BookOpen,
  Bus,
  Coffee,
  Dumbbell,
  Heater,
  type LucideIcon,
  ShieldCheck,
  ShowerHead,
  Utensils,
  WashingMachine,
  Wifi,
} from 'lucide-react-native';

/** İmkân simgeleri (detaydaki ızgara ve güncelleme formu). Adlar: dorms.amenities.<DEĞER> */
export const DORM_AMENITY_ICON: Record<DormAmenity, LucideIcon> = {
  WIFI: Wifi,
  MEALS: Utensils,
  SECURITY: ShieldCheck,
  STUDY_ROOM: BookOpen,
  LAUNDRY: WashingMachine,
  PRIVATE_BATH: ShowerHead,
  SHUTTLE: Bus,
  CAFETERIA: Coffee,
  GYM: Dumbbell,
  HEATING: Heater,
};
