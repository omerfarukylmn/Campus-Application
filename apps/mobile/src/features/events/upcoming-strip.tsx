import { useRouter } from 'expo-router';
import { AlertTriangle, CalendarX2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { ListGroup, ListRow, Skeleton } from '@/components/ui';
import { useTheme } from '@/theme';
import { useUpcomingEvents } from './api';
import { EventCard } from './event-card';

const CARD_WIDTH = 272;

/** Anasayfadaki yatay "Yaklaşan etkinlikler" şeridi */
export function UpcomingEventsStrip() {
  const { t } = useTranslation();
  const router = useRouter();
  const { spacing, radius } = useTheme();
  const query = useUpcomingEvents(6);

  if (query.isError) {
    return (
      <ListGroup>
        <ListRow
          icon={AlertTriangle}
          tone="danger"
          title={t('common.home.upcomingError')}
          subtitle={t('announcements.homeRetry')}
          onPress={() => void query.refetch()}
        />
      </ListGroup>
    );
  }
  if (query.data?.length === 0) {
    return (
      <ListGroup>
        <ListRow icon={CalendarX2} tone="neutral" title={t('common.home.noUpcoming')} />
      </ListGroup>
    );
  }
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={CARD_WIDTH + spacing.md}
      decelerationRate="fast"
      style={{ marginHorizontal: -spacing.lg }}
      contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
    >
      {query.data
        ? query.data.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              width={CARD_WIDTH}
              onPress={() => router.push({ pathname: '/events/[id]', params: { id: event.id } })}
            />
          ))
        : [0, 1].map((i) => (
            <Skeleton key={i} width={CARD_WIDTH} height={220} radius={radius.lg} />
          ))}
    </ScrollView>
  );
}
