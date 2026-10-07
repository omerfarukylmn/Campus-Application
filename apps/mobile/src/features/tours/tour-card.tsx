import { formatDistanceTr } from '@kampus/shared';
import { Clock, Flag, Footprints, Route } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText, Badge, Card, Photo, Skeleton } from '@/components/ui';
import { useTheme } from '@/theme';
import type { TourSummary } from './api';

const COVER = 140;

/** Süre · durak · mesafe satırı (liste kartı ve tur ayrıntısı) */
export function TourMeta({
  tour,
}: {
  tour: Pick<TourSummary, 'durationMinutes' | 'stopCount' | 'distanceMeters'>;
}) {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  const items = [
    { icon: Clock, text: t('tours.minutes', { count: tour.durationMinutes }) },
    { icon: Flag, text: t('tours.stops', { count: tour.stopCount }) },
    { icon: Footprints, text: formatDistanceTr(tour.distanceMeters) },
  ];
  return (
    <View style={[styles.row, { gap: spacing.lg }]}>
      {items.map(({ icon: Icon, text }) => (
        <View key={text} style={[styles.row, { gap: 6 }]}>
          <Icon size={14} color={colors.textMuted} />
          <AppText variant="caption">{text}</AppText>
        </View>
      ))}
    </View>
  );
}

/** Tur kartı — Tasarım: Map.tsx → ToursList. Sahibi: Üye 4 */
export function TourCard({ tour, onPress }: { tour: TourSummary; onPress: () => void }) {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  return (
    <Card padded={false} onPress={onPress} accessibilityLabel={tour.title} style={styles.clip}>
      <View style={[styles.cover, { backgroundColor: colors.primaryContainer }]}>
        {tour.coverUrl ? (
          <Photo uri={tour.coverUrl} alt={tour.title} radius={0} style={StyleSheet.absoluteFill} />
        ) : (
          <Route size={48} strokeWidth={1.5} color={colors.onPrimaryContainer} />
        )}
        {tour.isFeatured ? (
          <View style={[styles.badge, { left: spacing.md, top: spacing.md }]}>
            <Badge tone="tertiary" label={t('tours.featured')} />
          </View>
        ) : null}
      </View>
      <View style={{ padding: spacing.lg, gap: spacing.xs }}>
        <AppText variant="heading">{tour.title}</AppText>
        {tour.summary ? (
          <AppText variant="caption" muted>
            {tour.summary}
          </AppText>
        ) : null}
        <View style={{ marginTop: spacing.sm }}>
          <TourMeta tour={tour} />
        </View>
      </View>
    </Card>
  );
}

export function TourCardSkeleton() {
  const { spacing, radius } = useTheme();
  return (
    <Card padded={false} style={styles.clip}>
      <Skeleton height={COVER} radius={0} />
      <View style={{ padding: spacing.lg, gap: spacing.sm }}>
        <Skeleton width="50%" height={22} />
        <Skeleton width="70%" />
        <Skeleton width="60%" height={14} radius={radius.sm} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  clip: { overflow: 'hidden' },
  cover: { height: COVER, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute' },
});
