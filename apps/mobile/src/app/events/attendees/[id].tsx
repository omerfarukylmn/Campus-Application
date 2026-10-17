import { useLocalSearchParams } from 'expo-router';
import { Users } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Avatar,
  EmptyState,
  ErrorState,
  ListGroup,
  SearchBar,
  Skeleton,
  Switch,
  TopBar,
  useSnackbar,
} from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import { type Attendee, useAttendees, useCheckIn, useEvent } from '@/features/events/api';
import { useDebouncedValue } from '@/features/search/use-debounced-value';
import { useTheme } from '@/theme';

/**
 * Katılımcılar (topluluk yöneticisi) — Sahibi: Üye 3 · Tasarım: Events.tsx → Attendees
 * Ad veya bölümle arama; anahtarla yoklama ("Geldi").
 */
export default function AttendeesScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const [text, setText] = useState('');
  const search = useDebouncedValue(text.trim(), 300);
  const event = useEvent(id);
  const list = useAttendees(id, search);
  const refresh = usePullToRefresh(list.refetch);

  const count = event.data
    ? event.data.capacity
      ? t('events.manage.attendeesCount', {
          count: event.data.attendeeCount,
          capacity: event.data.capacity,
        })
      : t('events.manage.attendeesCountNoLimit', { count: event.data.attendeeCount })
    : '—';

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar title={t('events.attendees.title')} />
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md, paddingBottom: spacing.md }}>
        <View style={[styles.row, { gap: spacing.md }]}>
          <AppText variant="label">{count}</AppText>
          <AppText variant="caption" muted numberOfLines={1} style={[styles.flex, styles.right]}>
            {event.data?.title}
          </AppText>
        </View>
        <SearchBar placeholder={t('events.attendees.search')} value={text} onChangeText={setText} />
      </View>
      {list.isPending ? (
        <View style={{ paddingHorizontal: spacing.lg }}>
          <ListGroup>
            {[0, 1, 2, 3, 4].map((i) => (
              <View key={i} style={[styles.row, { padding: spacing.lg, gap: spacing.md }]}>
                <Skeleton width={40} height={40} radius={20} />
                <View style={[styles.flex, { gap: spacing.sm }]}>
                  <Skeleton width="60%" />
                  <Skeleton width="40%" height={12} />
                </View>
              </View>
            ))}
          </ListGroup>
        </View>
      ) : list.isError ? (
        <ErrorState message={list.error.message} onRetry={() => void list.refetch()} />
      ) : (
        <FlatList
          data={list.data.items}
          keyExtractor={(item) => item.userId}
          contentContainerStyle={{
            paddingHorizontal: spacing.lg,
            paddingBottom: insets.bottom + spacing.xl,
            flexGrow: 1,
          }}
          renderItem={({ item, index }) => (
            <AttendeeRow
              eventId={id}
              attendee={item}
              first={index === 0}
              last={index === list.data.items.length - 1}
            />
          )}
          onEndReachedThreshold={0.5}
          onEndReached={() => {
            if (list.hasNextPage && !list.isFetchingNextPage) void list.fetchNextPage();
          }}
          ListFooterComponent={
            list.isFetchingNextPage ? (
              <ActivityIndicator color={colors.primary} style={{ margin: spacing.lg }} />
            ) : null
          }
          ListEmptyComponent={
            search ? (
              <AppText muted style={{ textAlign: 'center', marginTop: spacing.xl }}>
                {t('events.attendees.noMatch')}
              </AppText>
            ) : (
              <EmptyState
                icon={Users}
                title={t('events.attendees.emptyTitle')}
                description={t('events.attendees.emptyText')}
              />
            )
          }
          refreshControl={
            <RefreshControl {...refresh} tintColor={colors.primary} colors={[colors.primary]} />
          }
        />
      )}
    </View>
  );
}

/** Kart içindeki satır: ilk ve son satırın köşeleri yuvarlak, aralarında ince çizgi */
function AttendeeRow({
  eventId,
  attendee: a,
  first,
  last,
}: {
  eventId: string;
  attendee: Attendee;
  first: boolean;
  last: boolean;
}) {
  const { t } = useTranslation();
  const snackbar = useSnackbar();
  const { colors, spacing, radius } = useTheme();
  const checkIn = useCheckIn(eventId);
  const [checked, setChecked] = useState(a.checkedIn);
  const subtitle = [a.departmentName, a.classYear ? t(`profile.classYear.${a.classYear}`) : null]
    .filter(Boolean)
    .join(' · ');

  return (
    <View
      style={[
        styles.row,
        {
          minHeight: 64,
          paddingLeft: spacing.lg,
          paddingRight: spacing.sm,
          gap: spacing.md,
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderTopWidth: first ? 1 : 0,
          borderBottomWidth: 1,
          borderTopLeftRadius: first ? radius.lg : 0,
          borderTopRightRadius: first ? radius.lg : 0,
          borderBottomLeftRadius: last ? radius.lg : 0,
          borderBottomRightRadius: last ? radius.lg : 0,
        },
      ]}
    >
      <Avatar name={a.fullName} uri={a.avatarUrl} />
      <View style={styles.flex}>
        <AppText variant="label" numberOfLines={1}>
          {a.fullName}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" muted numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {checked ? (
        <AppText variant="small" style={{ color: colors.success }}>
          {t('events.attendees.checkedIn')}
        </AppText>
      ) : null}
      <Switch
        label={t('events.attendees.markCheckedIn', { name: a.fullName })}
        value={checked}
        onValueChange={(next) => {
          setChecked(next);
          checkIn.mutate(
            { userId: a.userId, checkedIn: next },
            {
              onError: (error) => {
                setChecked(!next);
                snackbar.show(error.message);
              },
            },
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  right: { textAlign: 'right' },
});
