import { formatDateTr } from '@kampus/shared';
import { type Href, useRouter } from 'expo-router';
import { BellOff, CheckCheck } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, RefreshControl, SectionList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, EmptyState, ErrorState, TopBar } from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import {
  type AppNotification,
  useMarkAllRead,
  useMarkRead,
  useNotifications,
  useUnreadCount,
} from '@/features/notifications/api';
import {
  NotificationRow,
  NotificationRowSkeleton,
} from '@/features/notifications/notification-row';
import { useTheme } from '@/theme';

/**
 * Bildirimler — Sahibi: Üye 1 · Tasarım: design/make/src/kampus/Inbox.tsx → Notifications
 * Bugün / Daha önce grupları; dokununca okundu olur ve ilgili ekran açılır.
 */
export default function NotificationsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing, motion } = useTheme();
  const list = useNotifications();
  const unread = useUnreadCount(true);
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const [staggered, setStaggered] = useState(false);
  const refresh = usePullToRefresh(() => Promise.all([list.refetch(), unread.refetch()]));

  const items = useMemo(() => list.data ?? [], [list.data]);
  const unreadCount = unread.data ?? items.filter((n) => !n.readAt).length;
  const sections = useMemo(() => {
    const today = formatDateTr(new Date().toISOString());
    const isToday = (n: AppNotification) => formatDateTr(n.createdAt) === today;
    return [
      { key: 'today', title: t('notifications.today'), data: items.filter(isToday) },
      { key: 'earlier', title: t('notifications.earlier'), data: items.filter((n) => !isToday(n)) },
    ].filter((section) => section.data.length > 0);
  }, [items, t]);
  const order = useMemo(() => new Map(items.map((n, i) => [n.id, i])), [items]);

  const open = (n: AppNotification) => {
    if (!n.readAt) markRead.mutate(n.id);
    if (n.route?.startsWith('/')) router.push(n.route as Href);
  };

  const readAll = () => {
    setStaggered(true);
    markAll.mutate(undefined, {
      onSettled: () => setTimeout(() => setStaggered(false), 1000),
    });
  };

  const renderBody = () => {
    if (list.isPending) {
      return (
        <View accessibilityLabel={t('common.loading')}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <NotificationRowSkeleton key={i} />
          ))}
        </View>
      );
    }
    if (list.isError) {
      return <ErrorState message={list.error.message} onRetry={() => void list.refetch()} />;
    }
    return (
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl, flexGrow: 1 }}
        ListHeaderComponent={
          items.length > 0 ? (
            <View style={[styles.header, { paddingLeft: spacing.lg, paddingRight: spacing.sm }]}>
              <AppText variant="caption" muted style={styles.flex}>
                {unreadCount > 0
                  ? t('notifications.unread', { count: unreadCount })
                  : t('notifications.allRead')}
              </AppText>
              <Button
                variant="text"
                icon={CheckCheck}
                label={t('notifications.markAllRead')}
                disabled={unreadCount === 0}
                onPress={readAll}
              />
            </View>
          ) : null
        }
        renderSectionHeader={({ section }) => (
          <AppText
            variant="small"
            muted
            accessibilityRole="header"
            style={[
              styles.sectionTitle,
              { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.sm },
            ]}
          >
            {section.title}
          </AppText>
        )}
        renderItem={({ item }) => (
          <NotificationRow
            notification={item}
            fadeDelay={
              staggered ? Math.min(order.get(item.id) ?? 0, motion.staggerMax) * motion.stagger : 0
            }
            onPress={() => open(item)}
          />
        )}
        ItemSeparatorComponent={() => (
          <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />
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
          <EmptyState
            icon={BellOff}
            title={t('notifications.emptyTitle')}
            description={t('notifications.emptyText')}
            actionLabel={t('notifications.emptyAction')}
            onAction={() => router.push('/profile/settings')}
          />
        }
        refreshControl={
          <RefreshControl {...refresh} tintColor={colors.primary} colors={[colors.primary]} />
        }
      />
    );
  };

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar title={t('notifications.title')} />
      {renderBody()}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  sectionTitle: { textTransform: 'uppercase', letterSpacing: 0.8 },
});
