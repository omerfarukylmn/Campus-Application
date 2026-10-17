import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, Clock, Share2, Store, Ticket } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Appear,
  Banner,
  EmptyState,
  ErrorState,
  IconButton,
  Photo,
  Skeleton,
  TopBar,
} from '@/components/ui';
import { ApiClientError } from '@/core/api/errors';
import { type CampaignDetail, useCampaign } from '@/features/campaigns/api';
import { BusinessInfo } from '@/features/campaigns/business-info';
import { BUSINESS_CATEGORY_ICON } from '@/features/campaigns/category';
import { CodePanel } from '@/features/campaigns/code-panel';
import { formatUntil } from '@/features/campaigns/format';
import { CampaignManagePanel } from '@/features/campaigns/manage-panel';
import { RemindButton } from '@/features/campaigns/remind-button';
import { ReviewPanel } from '@/features/roles/review-panel';
import { useTheme } from '@/theme';

const COVER_HEIGHT = 160;

/**
 * Kampanya detayı — Sahibi: Üye 5 · Tasarım: design/make/src/kampus/Dining.tsx → DealDetail
 * Görsel + indirim rozeti, QR / indirim kodu, koşullar ve işletmenin yeri. Bitmiş kampanya
 * öğrenciye "sona erdi" olarak görünür; işletme sahibi ayrıca durum ve yönetim bölümünü görür.
 */
export default function CampaignDetailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const query = useCampaign(id);
  const gone = query.error instanceof ApiClientError && query.error.status === 404;
  const backToList = () => (router.canGoBack() ? router.back() : router.replace('/campaigns'));

  const share = (campaign: CampaignDetail) =>
    void Share.share({
      message: t('campaigns.shareText', {
        business: campaign.business.name,
        title: campaign.title,
        discount: campaign.discountLabel,
      }),
    });

  const renderBody = () => {
    if (query.isPending) return <DetailSkeleton />;
    if (gone) {
      return (
        <EmptyState
          icon={Ticket}
          title={t('campaigns.detailTitle')}
          description={query.error?.message}
          actionLabel={t('campaigns.backToList')}
          onAction={backToList}
        />
      );
    }
    if (query.isError) {
      return <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />;
    }
    const campaign = query.data;
    if (campaign.ended && !campaign.canManage) {
      return (
        <EmptyState
          icon={Ticket}
          title={t('campaigns.endedTitle')}
          description={t('campaigns.endedText', {
            business: campaign.business.name,
            date: formatUntil(campaign.endsAt),
          })}
          actionLabel={t('campaigns.backToList')}
          onAction={backToList}
        />
      );
    }
    return <Detail campaign={campaign} />;
  };

  const campaign = query.data;
  const shareable = campaign && campaign.status === 'APPROVED' && !campaign.ended;
  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar
        title={t('campaigns.detailTitle')}
        right={
          shareable ? (
            <IconButton
              icon={Share2}
              label={t('campaigns.share')}
              onPress={() => share(campaign)}
            />
          ) : undefined
        }
      />
      {renderBody()}
    </View>
  );
}

function Detail({ campaign }: { campaign: CampaignDetail }) {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing, radius } = useTheme();
  const { business } = campaign;
  const CategoryIcon = BUSINESS_CATEGORY_ICON[business.category];
  const cover = campaign.coverUrl ?? business.logoUrl;
  const live = campaign.status === 'APPROVED' && !campaign.ended && !campaign.upcoming;
  const remindable = campaign.status === 'APPROVED' && !campaign.ended;

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}>
      <View style={[styles.cover, { backgroundColor: colors.tertiaryContainer }]}>
        {cover ? (
          <Photo uri={cover} alt={business.name} radius={0} style={StyleSheet.absoluteFill} />
        ) : (
          <CategoryIcon size={56} strokeWidth={1.5} color={colors.onTertiaryContainer} />
        )}
        <View
          style={[
            styles.discount,
            {
              left: spacing.lg,
              bottom: spacing.lg,
              backgroundColor: colors.primary,
              borderRadius: radius.md,
              paddingHorizontal: spacing.md,
            },
          ]}
        >
          <AppText variant="label" style={{ color: colors.onPrimary }}>
            {campaign.discountLabel.startsWith('%')
              ? t('campaigns.discount', { label: campaign.discountLabel })
              : campaign.discountLabel}
          </AppText>
        </View>
      </View>

      <View style={{ padding: spacing.lg, gap: spacing.lg }}>
        <Appear index={0} style={{ gap: spacing.xs }}>
          <Pressable
            accessibilityRole="link"
            onPress={() =>
              router.push({ pathname: '/businesses/[id]', params: { id: business.id } })
            }
            style={[styles.row, { gap: spacing.sm, minHeight: 32 }]}
          >
            <Store size={14} color={colors.textMuted} />
            <AppText variant="caption" muted numberOfLines={1} style={styles.flex}>
              {`${business.name} · ${t(`campaigns.categories.${business.category}`)}`}
            </AppText>
          </Pressable>
          <AppText variant="title" accessibilityRole="header">
            {campaign.title}
          </AppText>
          <View style={[styles.row, { gap: spacing.xs }]}>
            <Clock size={13} color={campaign.endingSoon ? colors.warning : colors.textMuted} />
            <AppText
              variant="caption"
              muted={!campaign.endingSoon}
              style={campaign.endingSoon ? { color: colors.warning } : undefined}
            >
              {t('campaigns.until', { date: formatUntil(campaign.endsAt) })}
            </AppText>
          </View>
        </Appear>

        {campaign.upcoming && campaign.status === 'APPROVED' && !campaign.canManage ? (
          <Banner
            tone="primary"
            message={t('campaigns.upcoming', { date: formatUntil(campaign.startsAt) })}
          />
        ) : null}

        {remindable ? (
          <Appear index={1}>
            <RemindButton campaign={campaign} />
          </Appear>
        ) : null}

        {campaign.canManage ? <CampaignManagePanel campaign={campaign} /> : null}
        <ReviewPanel kind="campaigns" id={campaign.id} status={campaign.status} />

        {live || campaign.canManage ? (
          <Appear index={1}>
            <CodePanel campaign={campaign} />
          </Appear>
        ) : null}

        {campaign.conditions.length > 0 ? (
          <Appear index={2} style={{ gap: spacing.sm }}>
            <AppText variant="heading" accessibilityRole="header">
              {t('campaigns.conditions')}
            </AppText>
            {campaign.conditions.map((condition) => (
              <View key={condition} style={[styles.condition, { gap: spacing.sm }]}>
                <Check size={18} color={colors.success} style={styles.check} />
                <AppText muted style={styles.flex}>
                  {condition}
                </AppText>
              </View>
            ))}
          </Appear>
        ) : null}

        {campaign.description ? (
          <Appear index={3} style={{ gap: spacing.sm }}>
            <AppText variant="heading" accessibilityRole="header">
              {t('campaigns.description')}
            </AppText>
            <AppText muted selectable>
              {campaign.description}
            </AppText>
          </Appear>
        ) : null}

        <Appear index={4} style={{ gap: spacing.md }}>
          <AppText variant="heading" accessibilityRole="header">
            {t('campaigns.business')}
          </AppText>
          <BusinessInfo business={business} />
        </Appear>
      </View>
    </ScrollView>
  );
}

function DetailSkeleton() {
  const { t } = useTranslation();
  const { spacing, radius } = useTheme();
  return (
    <View accessibilityLabel={t('common.loading')} style={{ padding: spacing.lg, gap: spacing.md }}>
      <Skeleton height={COVER_HEIGHT} radius={radius.lg} />
      <Skeleton width="66%" height={24} />
      <Skeleton width="50%" />
      <Skeleton height={240} radius={radius.lg} />
      <Skeleton />
      <Skeleton width="80%" />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  cover: {
    height: COVER_HEIGHT,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  discount: { position: 'absolute', height: 32, justifyContent: 'center' },
  condition: { flexDirection: 'row', alignItems: 'flex-start' },
  check: { marginTop: 2 },
});
