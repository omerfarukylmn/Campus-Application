import { useRouter } from 'expo-router';
import { Megaphone, Search } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Appear, EmptyState, ErrorState, FilterChips, IconButton, TopBar } from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import {
  AnnouncementCard,
  AnnouncementCardSkeleton,
} from '@/features/announcements/announcement-card';
import { type AnnouncementCategory, useAnnouncements } from '@/features/announcements/api';
import { ANNOUNCEMENT_CATEGORIES } from '@/features/announcements/category';
import { useTheme } from '@/theme';

/**
 * Duyurular — Sahibi: Üye 1 · Tasarım: design/make/src/kampus/Inbox.tsx → Announcements
 * Kategori süzgeci, sabitlenenler en üstte; aşağı kaydırdıkça eski duyurular yüklenir.
 */
export default function AnnouncementsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const [category, setCategory] = useState<AnnouncementCategory | undefined>();
  const query = useAnnouncements(category);
  const refresh = usePullToRefresh(query.refetch);

  const chips = [undefined, ...ANNOUNCEMENT_CATEGORIES];
  const labels = chips.map((c) =>
    c ? t(`announcements.categories.${c}`) : t('announcements.all'),
  );

  const renderBody = () => {
    if (query.isPending) {
      return (
        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          {[0, 1, 2, 3].map((i) => (
            <AnnouncementCardSkeleton key={i} />
          ))}
        </View>
      );
    }
    if (query.isError) {
      return <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />;
    }
    return (
      <FlatList
        data={query.data}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          padding: spacing.lg,
          gap: spacing.md,
          paddingBottom: insets.bottom + spacing.xl,
          flexGrow: 1,
        }}
        renderItem={({ item, index }) => (
          <Appear index={index}>
            <AnnouncementCard
              announcement={item}
              onPress={() =>
                router.push({ pathname: '/announcements/[id]', params: { id: item.id } })
              }
            />
          </Appear>
        )}
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
        }}
        ListFooterComponent={
          query.isFetchingNextPage ? <ActivityIndicator color={colors.primary} /> : null
        }
        ListEmptyComponent={
          <EmptyState
            icon={Megaphone}
            title={t('announcements.emptyTitle')}
            description={t('announcements.emptyText')}
            actionLabel={category ? t('announcements.emptyAction') : undefined}
            onAction={category ? () => setCategory(undefined) : undefined}
          />
        }
        refreshControl={
          <RefreshControl {...refresh} tintColor={colors.primary} colors={[colors.primary]} />
        }
      />
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <TopBar
        title={t('announcements.title')}
        right={
          <IconButton
            icon={Search}
            label={t('announcements.search')}
            onPress={() => router.push('/search')}
          />
        }
      />
      <View
        style={{
          paddingVertical: spacing.md,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderColor: colors.border,
        }}
      >
        <FilterChips
          items={labels}
          value={chips.indexOf(category)}
          onChange={(i) => setCategory(chips[i])}
        />
      </View>
      {renderBody()}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
