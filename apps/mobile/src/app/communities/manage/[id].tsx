import { useLocalSearchParams, useRouter } from 'expo-router';
import { CalendarPlus, ChevronRight, Plus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Appear,
  Button,
  Card,
  EmptyState,
  ErrorState,
  IconButton,
  Skeleton,
  StatusBadge,
  TopBar,
} from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import { useManagedEvents } from '@/features/events/api';
import { formatEventWhen } from '@/features/events/format';
import { useTheme } from '@/theme';

/**
 * Etkinliklerimiz (topluluk yöneticisi) — Sahibi: Üye 3 · Tasarım: Events.tsx → MyEvents
 * Taslak, onayda, onaylanan ve reddedilen bütün etkinlikler; dokununca etkinlik sayfası açılır.
 */
export default function ManagedEventsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing, radius } = useTheme();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const query = useManagedEvents(id);
  const refresh = usePullToRefresh(query.refetch);
  const create = () => router.push({ pathname: '/events/new', params: { communityId: id } });

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar
        title={t('events.manage.title')}
        right={<IconButton icon={Plus} label={t('events.manage.new')} onPress={create} />}
      />
      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          gap: spacing.md,
          paddingBottom: insets.bottom + spacing.xl,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl {...refresh} tintColor={colors.primary} colors={[colors.primary]} />
        }
      >
        {query.isPending ? (
          [0, 1, 2].map((i) => <Skeleton key={i} height={92} radius={radius.lg} />)
        ) : query.isError ? (
          <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
        ) : query.data.items.length === 0 ? (
          <EmptyState
            icon={CalendarPlus}
            title={t('events.manage.empty')}
            description={t('events.manage.emptyText')}
            actionLabel={t('events.manage.new')}
            onAction={create}
          />
        ) : (
          <>
            {query.data.items.map((event, i) => (
              <Appear key={event.id} index={i}>
                <Card
                  accessibilityLabel={`${event.title}, ${t(`common.approval.${event.status}`)}`}
                  onPress={() =>
                    router.push({ pathname: '/events/[id]', params: { id: event.id } })
                  }
                >
                  <View style={[styles.row, { gap: spacing.md }]}>
                    <View style={[styles.flex, { gap: spacing.xs }]}>
                      <View style={[styles.row, { gap: spacing.sm }]}>
                        <StatusBadge status={event.status} />
                        {event.cancelledAt ? (
                          <AppText variant="small" style={{ color: colors.danger }}>
                            {t('events.cancelled')}
                          </AppText>
                        ) : null}
                      </View>
                      <AppText variant="label" numberOfLines={1} style={{ marginTop: spacing.xs }}>
                        {event.title}
                      </AppText>
                      <AppText variant="caption" muted>
                        {formatEventWhen(event.startsAt)}
                      </AppText>
                    </View>
                    <ChevronRight size={20} color={colors.textMuted} />
                  </View>
                </Card>
              </Appear>
            ))}
            {query.hasNextPage ? (
              <Button
                variant="text"
                label={t('common.loadMore')}
                loading={query.isFetchingNextPage}
                onPress={() => void query.fetchNextPage()}
              />
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
});
