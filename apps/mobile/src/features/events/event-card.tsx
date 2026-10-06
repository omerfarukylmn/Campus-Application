import { Check } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Badge, ImageCard, Skeleton } from '@/components/ui';
import { useTheme } from '@/theme';
import type { EventSummary } from './api';
import { formatEventWhen } from './format';

/**
 * Etkinlik kartı (Make: EventCard): kapak fotoğrafı, kategori, topluluk, başlık, zaman · yer,
 * katılımcı sayısı. Katılıyorsa sağ üstte "Katılıyorsun", iptal edildiyse "İptal edildi".
 */
export function EventCard({
  event,
  width,
  onPress,
}: {
  event: EventSummary;
  width?: number;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const topRight = event.cancelledAt ? (
    <Badge label={t('events.cancelled')} tone="danger" />
  ) : event.attending ? (
    <Badge label={t('events.attending')} tone="success" icon={Check} />
  ) : null;
  return (
    <ImageCard
      uri={event.coverUrl}
      width={width}
      badge={{ label: t(`events.categories.${event.category}`) }}
      topRight={topRight}
      overline={event.community.name}
      title={event.title}
      lines={[
        `${formatEventWhen(event.startsAt)} · ${event.location}`,
        t('events.going', { count: event.attendeeCount }),
      ]}
      onPress={onPress}
    />
  );
}

export function EventCardSkeleton() {
  const { radius } = useTheme();
  return <Skeleton height={220} radius={radius.lg} />;
}
