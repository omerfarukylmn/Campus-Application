import { useRouter } from 'expo-router';
import { Route } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Appear, EmptyState, ErrorState, TopBar } from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import { useTours } from '@/features/tours/api';
import { TourCard, TourCardSkeleton } from '@/features/tours/tour-card';
import { useTheme } from '@/theme';

/** Kampüs turları — Sahibi: Üye 4 · Tasarım: design/make/src/kampus/Map.tsx → ToursList */
export default function ToursScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const query = useTours();
  const refresh = usePullToRefresh(query.refetch);

  const renderBody = () => {
    if (query.isPending) {
      return [0, 1].map((i) => <TourCardSkeleton key={i} />);
    }
    if (query.isError) {
      return <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />;
    }
    if (query.data.length === 0) {
      return (
        <EmptyState icon={Route} title={t('tours.emptyTitle')} description={t('tours.emptyText')} />
      );
    }
    return query.data.map((tour, i) => (
      <Appear key={tour.id} index={i}>
        <TourCard
          tour={tour}
          onPress={() => router.push({ pathname: '/tours/[id]', params: { id: tour.id } })}
        />
      </Appear>
    ));
  };

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar title={t('tours.title')} />
      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          gap: spacing.md,
          paddingBottom: insets.bottom + spacing.xl,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl {...refresh} tintColor={colors.primary} colors={[colors.primary]} />
        }
      >
        <AppText muted>{t('tours.intro')}</AppText>
        {renderBody()}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
