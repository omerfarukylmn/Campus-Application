import { useLocalSearchParams, useRouter } from 'expo-router';
import { Settings2, Store } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Appear,
  Avatar,
  Badge,
  Banner,
  Button,
  EmptyState,
  ErrorState,
  IconButton,
  Skeleton,
  TopBar,
} from '@/components/ui';
import { ApiClientError } from '@/core/api/errors';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import { type Business, useBusiness, useBusinessCampaigns } from '@/features/campaigns/api';
import { BusinessInfo, useBusinessRatingText } from '@/features/campaigns/business-info';
import { CampaignCard, CampaignCardSkeleton } from '@/features/campaigns/campaign-card';
import { BUSINESS_CATEGORY_ICON } from '@/features/campaigns/category';
import { ReviewSection } from '@/features/comments/review-section';
import { useTheme } from '@/theme';

/**
 * İşletme sayfası — Sahibi: Üye 5
 * Bilgiler ve yol tarifi, geçerli kampanyaları ve işletme yorumları (comments → BUSINESS).
 * Sahibi ayrıca "İşletmeyi yönet" kısa yolunu görür.
 */
export default function BusinessScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const query = useBusiness(id);
  const gone = query.error instanceof ApiClientError && query.error.status === 404;
  const manage = () => router.push({ pathname: '/businesses/manage/[id]', params: { id } });

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar
        title={t('campaigns.business')}
        right={
          query.data?.canManage ? (
            <IconButton icon={Settings2} label={t('campaigns.manage.open')} onPress={manage} />
          ) : undefined
        }
      />
      {query.isPending ? (
        <BusinessSkeleton />
      ) : gone ? (
        <EmptyState
          icon={Store}
          title={t('campaigns.business')}
          description={query.error?.message}
          actionLabel={t('campaigns.backToList')}
          onAction={() => router.replace('/campaigns')}
        />
      ) : query.isError ? (
        <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
      ) : (
        <Detail business={query.data} refetch={query.refetch} onManage={manage} />
      )}
    </View>
  );
}

function Detail({
  business,
  refetch,
  onManage,
}: {
  business: Business;
  refetch: () => Promise<unknown>;
  onManage: () => void;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const campaigns = useBusinessCampaigns(business.id);
  const refresh = usePullToRefresh(() => Promise.all([refetch(), campaigns.refetch()]));
  const CategoryIcon = BUSINESS_CATEGORY_ICON[business.category];
  const ratingText = useBusinessRatingText(business.id);

  return (
    <ScrollView
      contentContainerStyle={{
        padding: spacing.lg,
        gap: spacing.xl,
        paddingBottom: insets.bottom + spacing.xl,
      }}
      refreshControl={
        <RefreshControl {...refresh} tintColor={colors.primary} colors={[colors.primary]} />
      }
    >
      <Appear index={0} style={{ gap: spacing.md }}>
        <View style={[styles.row, { gap: spacing.md }]}>
          <Avatar name={business.name} uri={business.logoUrl} size={64} />
          <View style={[styles.flex, { gap: spacing.xs }]}>
            <AppText variant="title" accessibilityRole="header">
              {business.name}
            </AppText>
            <View style={[styles.row, { gap: spacing.sm }]}>
              <Badge
                tone="tertiary"
                icon={CategoryIcon}
                label={t(`campaigns.categories.${business.category}`)}
              />
              {ratingText ? (
                <AppText variant="caption" muted numberOfLines={1} style={styles.flex}>
                  {ratingText}
                </AppText>
              ) : null}
            </View>
          </View>
        </View>
        {business.description ? (
          <AppText muted selectable>
            {business.description}
          </AppText>
        ) : null}
        {business.canManage ? (
          <Button
            variant="tonal"
            icon={Settings2}
            label={t('campaigns.manage.open')}
            onPress={onManage}
          />
        ) : null}
      </Appear>

      <Appear index={1}>
        <BusinessInfo business={business} withHeader={false} />
      </Appear>

      <Appear index={2} style={{ gap: spacing.md }}>
        <AppText variant="heading" accessibilityRole="header">
          {t('campaigns.businessCampaigns')}
        </AppText>
        {campaigns.isPending ? (
          <CampaignCardSkeleton />
        ) : campaigns.isError ? (
          <ErrorState message={campaigns.error.message} onRetry={() => void campaigns.refetch()} />
        ) : campaigns.data.length === 0 ? (
          <Banner tone="neutral" message={t('campaigns.noBusinessCampaigns')} />
        ) : (
          campaigns.data.map((campaign) => (
            <CampaignCard
              key={campaign.id}
              campaign={campaign}
              onPress={() =>
                router.push({ pathname: '/campaigns/[id]', params: { id: campaign.id } })
              }
            />
          ))
        )}
      </Appear>

      <Appear index={3}>
        <ReviewSection target={{ type: 'BUSINESS', id: business.id }} title={business.name} />
      </Appear>
    </ScrollView>
  );
}

function BusinessSkeleton() {
  const { t } = useTranslation();
  const { spacing, radius } = useTheme();
  return (
    <View accessibilityLabel={t('common.loading')} style={{ padding: spacing.lg, gap: spacing.md }}>
      <View style={[styles.row, { gap: spacing.md }]}>
        <Skeleton width={64} height={64} radius={32} />
        <View style={[styles.flex, { gap: spacing.sm }]}>
          <Skeleton width="70%" height={24} />
          <Skeleton width={96} height={24} />
        </View>
      </View>
      <Skeleton />
      <Skeleton width="80%" />
      <Skeleton height={180} radius={radius.lg} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
});
