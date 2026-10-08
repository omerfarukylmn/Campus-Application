import { useRouter } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Appear } from '@/components/ui';
import { useTheme } from '@/theme';
import type { ListingSummary } from './api';
import { ListingCard, ListingCardSkeleton } from './listing-card';

/** İki sütunlu ilan ızgarası (ekran kenar boşluğu 16, aralık 12) */
export function useGridColumn() {
  const { width } = useWindowDimensions();
  const { spacing } = useTheme();
  return Math.floor((Math.min(width, 640) - spacing.lg * 2 - spacing.md) / 2);
}

export function ListingGrid({ listings }: { listings: ListingSummary[] }) {
  const router = useRouter();
  const { spacing } = useTheme();
  const column = useGridColumn();
  return (
    <View style={[styles.grid, { gap: spacing.md }]}>
      {listings.map((listing, i) => (
        <Appear key={listing.id} index={Math.min(i, 8)} style={{ width: column }}>
          <ListingCard
            listing={listing}
            onPress={() => router.push({ pathname: '/listings/[id]', params: { id: listing.id } })}
          />
        </Appear>
      ))}
    </View>
  );
}

export function ListingGridSkeleton() {
  const { spacing } = useTheme();
  const column = useGridColumn();
  return (
    <View style={[styles.grid, { gap: spacing.md }]}>
      {[0, 1, 2, 3].map((i) => (
        <View key={i} style={{ width: column }}>
          <ListingCardSkeleton size={column} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
});
