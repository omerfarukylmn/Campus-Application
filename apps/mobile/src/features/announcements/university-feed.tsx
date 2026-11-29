import { useRouter } from 'expo-router';
import { Megaphone } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Appear, EmptyState, ErrorState, FilterChips } from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import { useTheme } from '@/theme';
import { AnnouncementCard, AnnouncementCardSkeleton } from './announcement-card';
import { refreshUniversitySite, type UniversityFilter, useUniversityFeed } from './api';
import { ANNOUNCEMENT_CATEGORIES } from './category';
import { WebAnnouncementCard } from './web-announcement-card';
import { useWebDay } from './web-day';

/** Süzgeç çipleri: Tümü · firat.edu.tr · panel duyurusu kategorileri */
const FILTERS: UniversityFilter[] = [
  {},
  { source: 'WEB' },
  ...ANNOUNCEMENT_CATEGORIES.map((category) => ({ category })),
];

/**
 * "Üniversite" sekmesi: www.firat.edu.tr duyuruları ile panelden yayımlanan uygulama duyuruları,
 * tarih sırasıyla (sabitlenenler en üstte). Kategori seçilince yalnızca o kategorideki uygulama
 * duyuruları görünür. Sahibi: Üye 1
 */
export function UniversityFeedList() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const [index, setIndex] = useState(0);
  const filter = FILTERS[index] ?? {};
  const query = useUniversityFeed(filter);
  const pull = usePullToRefresh(async () => {
    if (!filter.category) await refreshUniversitySite().catch(() => undefined);
    await query.refetch();
  });
  const webDay = useWebDay();
  const labels = FILTERS.map((f) =>
    f.category
      ? t(`announcements.categories.${f.category}`)
      : f.source === 'WEB'
        ? t('announcements.web.university')
        : t('announcements.all'),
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
        keyExtractor={(item) => item.announcement?.id ?? item.web?.id ?? ''}
        contentContainerStyle={{
          padding: spacing.lg,
          gap: spacing.md,
          paddingBottom: insets.bottom + spacing.xl,
          flexGrow: 1,
        }}
        renderItem={({ item, index: i }) => (
          <Appear index={i}>
            {item.announcement ? (
              <AnnouncementCard
                announcement={item.announcement}
                onPress={() =>
                  router.push({
                    pathname: '/announcements/[id]',
                    params: { id: item.announcement?.id ?? '' },
                  })
                }
              />
            ) : item.web ? (
              <WebAnnouncementCard
                item={item.web}
                day={webDay(item.web.publishedAt)}
                onPress={() =>
                  router.push({
                    pathname: '/announcements/web/[id]',
                    params: { id: item.web?.id ?? '' },
                  })
                }
              />
            ) : null}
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
            actionLabel={index > 0 ? t('announcements.emptyAction') : undefined}
            onAction={index > 0 ? () => setIndex(0) : undefined}
          />
        }
        refreshControl={
          <RefreshControl {...pull} tintColor={colors.primary} colors={[colors.primary]} />
        }
      />
    );
  };

  return (
    <View style={styles.root}>
      <View
        style={{
          paddingVertical: spacing.md,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderColor: colors.border,
        }}
      >
        <FilterChips items={labels} value={index} onChange={setIndex} />
      </View>
      {renderBody()}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
