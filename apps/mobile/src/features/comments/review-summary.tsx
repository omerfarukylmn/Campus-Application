import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText, CountUp, Rating, Skeleton } from '@/components/ui';
import { useTheme } from '@/theme';
import type { CommentSummary } from './api';

/**
 * Ortalama puan ve yıldız dağılımı — Tasarım: design/make/src/kampus/m3.tsx → ReviewSummary
 * Solda büyük ortalama, yıldızlar ve yorum sayısı; sağda 5→1 yıldız çubukları.
 */
export function ReviewSummary({ summary }: { summary: CommentSummary }) {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const empty = summary.ratingCount === 0;
  return (
    <View style={[styles.row, { gap: spacing.xl }]}>
      <View style={styles.left}>
        {empty || summary.average === null ? (
          <AppText variant="display">—</AppText>
        ) : (
          <CountUp value={summary.average} decimals={1} variant="display" />
        )}
        <Rating value={summary.average ?? 0} size={14} showValue={false} />
        <AppText variant="caption" muted style={{ marginTop: spacing.xs }}>
          {empty ? t('comments.noRating') : t('comments.count', { count: summary.ratingCount })}
        </AppText>
      </View>
      <View style={[styles.flex, { gap: spacing.xs }]}>
        {summary.distribution.map((count, i) => {
          const stars = 5 - i;
          const share = empty ? 0 : count / summary.ratingCount;
          return (
            <View
              key={stars}
              accessible
              accessibilityLabel={t('comments.distributionLabel', { stars, count })}
              style={[styles.row, { gap: spacing.sm }]}
            >
              <AppText variant="caption" muted style={styles.star}>
                {stars}
              </AppText>
              <View
                style={[
                  styles.track,
                  { backgroundColor: colors.surfaceHigh, borderRadius: radius.pill },
                ]}
              >
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${Math.round(share * 100)}%`,
                      backgroundColor: colors.primary,
                      borderRadius: radius.pill,
                    },
                  ]}
                />
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export function ReviewSummarySkeleton() {
  const { spacing, radius } = useTheme();
  return (
    <View style={[styles.row, { gap: spacing.xl }]}>
      <Skeleton width={96} height={90} radius={radius.lg} />
      <View style={[styles.flex, { gap: 10 }]}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} height={8} radius={4} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  left: { alignItems: 'center', minWidth: 96 },
  star: { width: 10, textAlign: 'center' },
  track: { flex: 1, height: 6, overflow: 'hidden' },
  fill: { height: '100%' },
});
