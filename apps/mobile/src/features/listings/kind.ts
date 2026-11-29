import type { ListingKind } from '@kampus/shared';
import { type LucideIcon, Package, PackageSearch, Users } from 'lucide-react-native';

/** İlan türlerinin simgesi (sekme, form, fotoğrafsız kart) */
export const LISTING_KIND_ICON: Record<ListingKind, LucideIcon> = {
  ITEM: Package,
  ROOMMATE: Users,
  LOST: PackageSearch,
};
