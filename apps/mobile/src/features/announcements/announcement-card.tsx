import { formatDateTr } from '@kampus/shared';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText, Badge, Card, Skeleton } from '@/components/ui';
import { useTheme } from '@/theme';
import type { AnnouncementSummary } from './api';
import { CATEGORY_STYLE } from './category';

/** Duyuru listesindeki kart: kategori, sabit işareti, tarih, başlık, kısa metin, birim */
export function AnnouncementCard({
  announcement: a,
  onPress,
}: {
  announcement: AnnouncementSummary;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  const date = a.publishedAt ? formatDateTr(a.publishedAt) : '';
  return (
    <Card
      onPress={onPress}
      accessibilityLabel={[a.isPinned ? t('announcements.pinned') : '', a.title, a.unit, date]
        .filter(Boolean)
        .join(', ')}
      style={a.isPinned ? { borderColor: colors.primary } : undefined}
    >
      <View style={[styles.row, { gap: spacing.sm }]}>
        <Badge
          label={t(`announcements.categories.${a.category}`)}
          tone={CATEGORY_STYLE[a.category].tone}
          icon={CATEGORY_STYLE[a.category].icon}
        />
        {a.isPinned ? (
          <AppText variant="small" style={{ color: colors.primary }}>
            {t('announcements.pinned')}
          </AppText>
        ) : null}
        <AppText variant="caption" muted style={styles.date}>
          {date}
        </AppText>
      </View>
      <AppText variant="label" style={{ marginTop: spacing.sm }}>
        {a.title}
      </AppText>
      <AppText variant="caption" muted numberOfLines={2} style={{ marginTop: spacing.xs }}>
        {a.excerpt}
      </AppText>
      <AppText variant="caption" muted style={{ marginTop: spacing.sm }}>
        {a.unit}
      </AppText>
    </Card>
  );
}

export function AnnouncementCardSkeleton() {
  const { spacing } = useTheme();
  return (
    <Card>
      <View style={{ gap: spacing.sm }}>
        <Skeleton width="33%" height={20} />
        <Skeleton height={18} />
        <Skeleton width="80%" />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  date: { marginLeft: 'auto' },
});
