import {
  CalendarDays,
  GraduationCap,
  Info,
  type LucideIcon,
  Megaphone,
  MessageCircle,
  MessageSquare,
  Tag,
  Users,
  Utensils,
} from 'lucide-react-native';
import type { Tone } from '@/components/ui';
import type { ConfigurableNotificationType, NotificationType } from './api';

/** Her bildirim türünün simgesi ve rengi (kutuda ve Ayarlar'da aynı) */
export const NOTIFICATION_STYLE: Record<NotificationType, { icon: LucideIcon; tone: Tone }> = {
  ANNOUNCEMENT: { icon: Megaphone, tone: 'danger' },
  EVENT: { icon: CalendarDays, tone: 'primary' },
  COMMUNITY: { icon: Users, tone: 'tertiary' },
  LISTING: { icon: MessageSquare, tone: 'success' },
  MENU: { icon: Utensils, tone: 'warning' },
  CAMPAIGN: { icon: Tag, tone: 'primary' },
  COMMENT: { icon: MessageCircle, tone: 'success' },
  SYSTEM: { icon: Info, tone: 'neutral' },
  ACADEMIC: { icon: GraduationCap, tone: 'tertiary' },
};

/** Ayarlar'da gösterilen, kullanıcının kapatabildiği türler (sırasıyla) */
export const CONFIGURABLE_TYPES: ConfigurableNotificationType[] = [
  'ANNOUNCEMENT',
  'EVENT',
  'COMMUNITY',
  'LISTING',
  'MENU',
  'CAMPAIGN',
  'COMMENT',
  'ACADEMIC',
];
