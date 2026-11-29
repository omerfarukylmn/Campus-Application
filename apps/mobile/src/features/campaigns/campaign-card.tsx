import { Clock } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText, Card, Photo, Skeleton } from '@/components/ui';
import { useTheme } from '@/theme';
import type { CampaignSummary } from './api';
import { BUSINESS_CATEGORY_ICON } from './category';
import { formatUntil } from './format';

const THUMB = 88;

/**
 * Kampanya satırı — Tasarım: design/make/src/kampus/Dining.tsx → Deals
 * Solda görsel (yoksa tür simgesi), işletme adı ve indirim rozeti, başlık, bitiş tarihi.
 */
export function CampaignCard({
  campaign,
  onPress,
}: {
  campaign: CampaignSummary;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const Icon = BUSINESS_CATEGORY_ICON[campaign.business.category];
  const until = formatUntil(campaign.endsAt);
  return (
    <Card
      onPress={onPress}
      padded={false}
      accessibilityLabel={`${campaign.business.name}, ${campaign.discountLabel}, ${campaign.title}`}
      style={[styles.row, { padding: spacing.md, gap: spacing.md }]}
    >
      <View
        style={[
          styles.thumb,
          { borderRadius: radius.md, backgroundColor: colors.tertiaryContainer },
        ]}
      >
        {campaign.coverUrl || campaign.business.logoUrl ? (
          <Photo
            uri={campaign.coverUrl ?? campaign.business.logoUrl}
            radius={radius.md}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <Icon size={32} color={colors.onTertiaryContainer} />
        )}
      </View>
      <View style={styles.flex}>
        <View style={[styles.row, { gap: spacing.sm }]}>
          <AppText variant="small" muted numberOfLines={1} style={styles.flex}>
            {campaign.business.name}
          </AppText>
          <View
            style={[
              styles.badge,
              {
                backgroundColor: colors.primary,
                borderRadius: radius.sm,
                paddingHorizontal: spacing.sm,
              },
            ]}
          >
            <AppText variant="small" style={{ color: colors.onPrimary }}>
              {campaign.discountLabel}
            </AppText>
          </View>
        </View>
        <AppText variant="label" numberOfLines={2} style={{ marginTop: spacing.xs }}>
          {campaign.title}
        </AppText>
        <View style={[styles.row, { gap: 4, marginTop: spacing.xs }]}>
          <Clock size={12} color={campaign.endingSoon ? colors.warning : colors.textMuted} />
          <AppText
            variant={campaign.endingSoon ? 'small' : 'caption'}
            muted={!campaign.endingSoon}
            style={campaign.endingSoon ? { color: colors.warning } : undefined}
          >
            {campaign.endingSoon
              ? t('campaigns.endingSoon', { date: until })
              : t('campaigns.untilShort', { date: until })}
          </AppText>
        </View>
      </View>
    </Card>
  );
}

export function CampaignCardSkeleton() {
  const { spacing, radius } = useTheme();
  return (
    <Card padded={false} style={[styles.row, { padding: spacing.md, gap: spacing.md }]}>
      <Skeleton width={THUMB} height={THUMB} radius={radius.md} />
      <View style={[styles.flex, { gap: spacing.sm }]}>
        <Skeleton width="50%" />
        <Skeleton width="80%" height={20} />
        <Skeleton width="40%" height={12} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, minWidth: 0 },
  thumb: {
    width: THUMB,
    height: THUMB,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: { height: 24, justifyContent: 'center' },
});
