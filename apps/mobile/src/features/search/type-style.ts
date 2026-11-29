import {
  BedDouble,
  CalendarDays,
  Link,
  type LucideIcon,
  MapPin,
  Megaphone,
  Package,
  Route,
  Tag,
  Users,
} from 'lucide-react-native';
import type { SearchType } from './api';

/** Fotoğrafı olmayan sonuçta kutuda görünen simge */
export const SEARCH_TYPE_ICON: Record<SearchType, LucideIcon> = {
  EVENT: CalendarDays,
  COMMUNITY: Users,
  PLACE: MapPin,
  ANNOUNCEMENT: Megaphone,
  LISTING: Package,
  DORM: BedDouble,
  CAMPAIGN: Tag,
  TOUR: Route,
  LINK: Link,
};
