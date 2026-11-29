import { formatDateTr } from '@kampus/shared';
import { Clock, MapPin } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText, Badge, Card, Photo, Skeleton } from '@/components/ui';
import { useTheme } from '@/theme';
import type { ListingSummary } from './api';
import { listingPrice, listingTag } from './format';
import { LISTING_KIND_ICON } from './kind';

/**
 * İlan kartı (2 sütunlu ızgara) — Tasarım: design/make/src/kampus/Ads.tsx → AdCard
 * Kare kapak (yoksa tür simgesi), köşede rozet, başlık, fiyat, konum ve tarih.
 */
export function ListingCard({
  listing,
  onPress,
}: {
  listing: ListingSummary;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  const price = listingPrice(listing, t);
  const tag = listingTag(listing, t);
  const Icon = LISTING_KIND_ICON[listing.kind];
  return (
    <Card
      onPress={onPress}
      padded={false}
      accessibilityLabel={[listing.title, price, listing.location].filter(Boolean).join(', ')}
      style={styles.clip}
    >
      <View style={[styles.cover, { backgroundColor: colors.surfaceHigh }]}>
        {listing.coverUrl ? (
          <Photo
            uri={listing.coverUrl}
            alt={listing.title}
            radius={0}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <Icon size={36} color={colors.textMuted} />
        )}
        {tag ? (
          <View style={[styles.tag, { left: spacing.sm, top: spacing.sm }]}>
            <Badge label={tag.label} tone={tag.tone} />
          </View>
        ) : null}
      </View>
      <View style={{ padding: spacing.md, gap: 2 }}>
        <AppText variant="label" numberOfLines={2} style={styles.title}>
          {listing.title}
        </AppText>
        {price ? (
          <AppText variant="label" style={{ color: colors.primary }} numberOfLines={1}>
            {price}
          </AppText>
        ) : null}
        <View style={[styles.row, { gap: 4, marginTop: spacing.xs }]}>
          <MapPin size={12} color={colors.textMuted} />
          <AppText variant="caption" muted numberOfLines={1} style={styles.flex}>
            {listing.location}
          </AppText>
        </View>
        <View style={[styles.row, { gap: 4 }]}>
          <Clock size={12} color={colors.textMuted} />
          <AppText variant="caption" muted numberOfLines={1}>
            {formatDateTr(listing.publishedAt)}
          </AppText>
        </View>
      </View>
    </Card>
  );
}

/** size: kartın genişliği (kapak kare) */
export function ListingCardSkeleton({ size }: { size: number }) {
  const { spacing } = useTheme();
  return (
    <Card padded={false} style={styles.clip}>
      <Skeleton radius={0} height={size} />
      <View style={{ padding: spacing.md, gap: spacing.sm }}>
        <Skeleton height={16} />
        <Skeleton width="50%" height={16} />
        <Skeleton width="75%" height={12} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  cover: { aspectRatio: 1, width: '100%', alignItems: 'center', justifyContent: 'center' },
  tag: { position: 'absolute' },
  title: { minHeight: 40 },
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, minWidth: 0 },
});
