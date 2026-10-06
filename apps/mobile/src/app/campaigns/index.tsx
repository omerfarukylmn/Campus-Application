import { BUSINESS_CATEGORIES } from '@kampus/shared';
import { useRouter } from 'expo-router';
import { SearchX } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Appear, Button, EmptyState, ErrorState, FilterChips, TopBar } from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import { useAuth } from '@/core/auth/use-auth';
import { type BusinessCategory, useCampaigns } from '@/features/campaigns/api';
import { CampaignCard, CampaignCardSkeleton } from '@/features/campaigns/campaign-card';
import { useTheme } from '@/theme';

type Filter = 'all' | BusinessCategory;
const FILTERS: Filter[] = ['all', ...BUSINESS_CATEGORIES];

/**
 * İndirim ve kampanyalar — Sahibi: Üye 5 · Tasarım: design/make/src/kampus/Dining.tsx → Deals
 * Yalnızca onaylı, başlamış ve bitmemiş kampanyalar; bitişi yakın olan önce.
 */
export default function CampaignsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const { isSignedIn } = useAuth();
  const [filter, setFilter] = useState<Filter>('all');
  const query = useCampaigns(filter === 'all' ? undefined : filter);
  const refresh = usePullToRefresh(query.refetch);
  const labelOf = (f: Filter) =>
    f === 'all' ? t('campaigns.all') : t(`campaigns.categories.${f}`);

  const renderBody = () => {
    if (query.isPending) {
      return (
        <View style={{ gap: spacing.md }}>
          {[0, 1, 2, 3].map((i) => (
            <CampaignCardSkeleton key={i} />
          ))}
        </View>
      );
    }
    if (query.isError) {
      return <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />;
    }
    if (query.data.items.length === 0) {
      return (
        <EmptyState
          icon={SearchX}
          title={filter === 'all' ? t('campaigns.emptyAllTitle') : t('campaigns.emptyTitle')}
          description={t('campaigns.emptyText')}
          actionLabel={isSignedIn ? t('campaigns.settingsAction') : undefined}
          onAction={isSignedIn ? () => router.push('/profile/settings') : undefined}
        />
      );
    }
    return (
      <View style={{ gap: spacing.md }}>
        {query.data.items.map((campaign, i) => (
          <Appear key={campaign.id} index={Math.min(i, 8)}>
            <CampaignCard
              campaign={campaign}
              onPress={() =>
                router.push({ pathname: '/campaigns/[id]', params: { id: campaign.id } })
              }
            />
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
      </View>
    );
  };

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar title={t('campaigns.title')} />
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl, flexGrow: 1 }}
        refreshControl={
          <RefreshControl {...refresh} tintColor={colors.primary} colors={[colors.primary]} />
        }
      >
        <View style={{ paddingVertical: spacing.md }}>
          <FilterChips
            items={FILTERS.map(labelOf)}
            value={FILTERS.indexOf(filter)}
            onChange={(i) => setFilter(FILTERS[i] ?? 'all')}
          />
        </View>
        <View style={{ paddingHorizontal: spacing.lg, flexGrow: 1 }}>{renderBody()}</View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
