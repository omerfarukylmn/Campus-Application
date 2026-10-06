import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { CalendarX2, Search, SearchX, UsersRound } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import {
  AppText,
  Appear,
  Button,
  EmptyState,
  ErrorState,
  FadeSwap,
  FilterChips,
  IconButton,
  LargeTitleScreen,
  Tabs,
} from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import { useAuth } from '@/core/auth/use-auth';
import {
  type EventCategory,
  type EventRange,
  type EventSummary,
  eventsKeys,
  useEvents,
  useJoinedEvents,
} from '@/features/events/api';
import { EVENT_CATEGORIES } from '@/features/events/category';
import { EventCard, EventCardSkeleton } from '@/features/events/event-card';
import { useTheme } from '@/theme';

type Tab = 'discover' | 'joined';
const RANGES: (EventRange | undefined)[] = [undefined, 'today', 'week', 'weekend', 'month'];

/**
 * Etkinlikler sekmesi — Sahibi: Üye 3 · Tasarım: design/make/src/kampus/Events.tsx → EventsTab
 * Keşfet: kategori ve tarih süzgeci. Katıldıklarım: yaklaşanlar ve geçmiş (giriş gerekir).
 */
export default function EventsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { spacing } = useTheme();
  const { isSignedIn } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>('discover');
  const [category, setCategory] = useState<EventCategory | undefined>();
  const [range, setRange] = useState<EventRange | undefined>();
  const refresh = usePullToRefresh(() =>
    queryClient.invalidateQueries({ queryKey: eventsKeys.all }),
  );

  const categories = [undefined, ...EVENT_CATEGORIES];
  const header = (
    <View style={{ gap: spacing.md, marginBottom: spacing.lg }}>
      <Tabs
        items={[
          ['discover', t('events.tabs.discover')],
          ['joined', t('events.tabs.joined')],
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'discover' ? (
        <View style={{ gap: spacing.sm }}>
          <FilterChips
            items={categories.map((c) =>
              c ? t(`events.categories.${c}`) : t('events.allCategories'),
            )}
            value={categories.indexOf(category)}
            onChange={(i) => setCategory(categories[i])}
          />
          <FilterChips
            items={RANGES.map((r) => t(`events.ranges.${r ?? 'all'}`))}
            value={RANGES.indexOf(range)}
            onChange={(i) => setRange(RANGES[i])}
          />
        </View>
      ) : null}
    </View>
  );

  return (
    <LargeTitleScreen
      title={t('events.title')}
      refreshing={refresh.refreshing}
      onRefresh={refresh.onRefresh}
      right={
        <>
          <IconButton
            icon={Search}
            label={t('events.search')}
            onPress={() => router.push('/search')}
          />
          <IconButton
            icon={UsersRound}
            label={t('events.communities')}
            onPress={() => router.push('/communities')}
          />
        </>
      }
      header={header}
    >
      <FadeSwap value={`${tab}|${category ?? ''}|${range ?? ''}`}>
        {() =>
          tab === 'discover' ? (
            <Discover
              category={category}
              range={range}
              onClear={() => {
                setCategory(undefined);
                setRange(undefined);
              }}
            />
          ) : isSignedIn ? (
            <Joined onDiscover={() => setTab('discover')} />
          ) : (
            <EmptyState
              icon={CalendarX2}
              title={t('events.emptyJoinedTitle')}
              description={t('events.emptyJoinedText')}
              actionLabel={t('events.guestJoin')}
              onAction={() => router.push('/login')}
            />
          )
        }
      </FadeSwap>
    </LargeTitleScreen>
  );
}

function Discover({
  category,
  range,
  onClear,
}: {
  category?: EventCategory;
  range?: EventRange;
  onClear: () => void;
}) {
  const { t } = useTranslation();
  const query = useEvents({ category, range });
  if (query.isPending) return <Skeletons />;
  if (query.isError) {
    return <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />;
  }
  if (query.data.items.length === 0) {
    return (
      <EmptyState
        icon={SearchX}
        title={t('events.emptyDiscoverTitle')}
        description={t('events.emptyDiscoverText')}
        actionLabel={category || range ? t('events.clearFilters') : undefined}
        onAction={category || range ? onClear : undefined}
      />
    );
  }
  return (
    <EventList
      events={query.data.items}
      hasMore={query.hasNextPage}
      loadingMore={query.isFetchingNextPage}
      onMore={() => void query.fetchNextPage()}
    />
  );
}

function Joined({ onDiscover }: { onDiscover: () => void }) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const upcoming = useJoinedEvents('upcoming', true);
  const past = useJoinedEvents('past', true);
  if (upcoming.isPending) return <Skeletons />;
  if (upcoming.isError) {
    return <ErrorState message={upcoming.error.message} onRetry={() => void upcoming.refetch()} />;
  }
  const pastItems = past.data?.items ?? [];
  if (upcoming.data.items.length === 0 && pastItems.length === 0) {
    return (
      <EmptyState
        icon={CalendarX2}
        title={t('events.emptyJoinedTitle')}
        description={t('events.emptyJoinedText')}
        actionLabel={t('events.discoverAction')}
        onAction={onDiscover}
      />
    );
  }
  return (
    <View style={{ gap: spacing.xl }}>
      {upcoming.data.items.length > 0 ? (
        <View style={{ gap: spacing.md }}>
          <SectionLabel text={t('events.upcomingCount', { count: upcoming.data.total })} />
          <EventList
            events={upcoming.data.items}
            hasMore={upcoming.hasNextPage}
            loadingMore={upcoming.isFetchingNextPage}
            onMore={() => void upcoming.fetchNextPage()}
          />
        </View>
      ) : null}
      {pastItems.length > 0 ? (
        <View style={{ gap: spacing.md }}>
          <SectionLabel text={t('events.past')} />
          <EventList
            events={pastItems}
            hasMore={past.hasNextPage}
            loadingMore={past.isFetchingNextPage}
            onMore={() => void past.fetchNextPage()}
          />
        </View>
      ) : null}
    </View>
  );
}

function EventList({
  events,
  hasMore,
  loadingMore,
  onMore,
}: {
  events: EventSummary[];
  hasMore: boolean;
  loadingMore: boolean;
  onMore: () => void;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.md }}>
      {events.map((event, i) => (
        <Appear key={event.id} index={i}>
          <EventCard
            event={event}
            onPress={() => router.push({ pathname: '/events/[id]', params: { id: event.id } })}
          />
        </Appear>
      ))}
      {hasMore ? (
        <Button
          variant="text"
          label={t('common.loadMore')}
          loading={loadingMore}
          onPress={onMore}
        />
      ) : null}
    </View>
  );
}

function SectionLabel({ text }: { text: string }) {
  return (
    <AppText
      variant="small"
      muted
      accessibilityRole="header"
      style={{ textTransform: 'uppercase', letterSpacing: 0.8 }}
    >
      {text}
    </AppText>
  );
}

function Skeletons() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.md }} accessibilityLabel={t('common.loading')}>
      <EventCardSkeleton />
      <EventCardSkeleton />
    </View>
  );
}
