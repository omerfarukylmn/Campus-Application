import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, Navigation, Play, Route, Share2 } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Linking,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Appear,
  Button,
  EmptyState,
  ErrorState,
  IconButton,
  Skeleton,
  TopBar,
  useSnackbar,
} from '@/components/ui';
import { ApiClientError } from '@/core/api/errors';
import { ReviewSection } from '@/features/comments/review-section';
import { CampusMap } from '@/features/places/campus-map';
import type { CampusMapHandle } from '@/features/places/campus-map.types';
import { walkingDirectionsUrl } from '@/features/places/format';
import { useUserLocation } from '@/features/places/use-user-location';
import { type TourDetail, useTour } from '@/features/tours/api';
import { TourMeta } from '@/features/tours/tour-card';
import { useTheme } from '@/theme';

const CARD_WIDTH = 280;

/**
 * Tur ayrıntısı — Sahibi: Üye 4 · Tasarım: design/make/src/kampus/Map.tsx → TourDetail
 * Üstte rota ve numaralı duraklar, altta durak kartları. "Turu başlat" durak durak ilerletir:
 * her durakta anlatım ve o durağa yürüyerek yol tarifi. Altta tur yorumları (comments → TOUR).
 */
export default function TourScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const query = useTour(id);
  const gone = query.error instanceof ApiClientError && query.error.status === 404;

  if (query.isSuccess) return <Detail tour={query.data} />;
  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar title={t('tours.detailTitle')} />
      {query.isPending ? (
        <DetailSkeleton />
      ) : gone ? (
        <EmptyState
          icon={Route}
          title={t('tours.detailTitle')}
          description={t('tours.notFound')}
          actionLabel={t('tours.backToList')}
          onAction={() => router.replace('/tours')}
        />
      ) : (
        <ErrorState message={query.error?.message} onRetry={() => void query.refetch()} />
      )}
    </View>
  );
}

function Detail({ tour }: { tour: TourDetail }) {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const snackbar = useSnackbar();
  const { colors, spacing, radius } = useTheme();
  const location = useUserLocation();
  const map = useRef<CampusMapHandle>(null);
  const cards = useRef<ScrollView>(null);
  const [active, setActive] = useState(0);
  const [started, setStarted] = useState(false);
  const stops = tour.stops;
  const current = stops[active];
  const mapHeight = Math.round(height * 0.42);
  const footer = started ? 196 : 88;

  const goTo = (index: number, scroll = true) => {
    const stop = stops[index];
    if (!stop) return;
    setActive(index);
    map.current?.focus(stop.place);
    if (scroll) cards.current?.scrollTo({ x: index * (CARD_WIDTH + spacing.md), animated: true });
  };

  const share = () =>
    void Share.share({
      message: t('tours.shareText', {
        title: tour.title,
        stops: tour.stopCount,
        minutes: tour.durationMinutes,
      }),
    });

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <View style={{ height: mapHeight }}>
        <CampusMap
          ref={map}
          points={stops.map((s) => ({
            id: s.place.id,
            lat: s.place.lat,
            lng: s.place.lng,
            label: `${t('tours.stopOf', { current: s.position, total: stops.length })}: ${s.place.name}`,
            name: s.place.name,
            number: s.position,
          }))}
          route={stops.map((s) => s.place)}
          initialFit={stops.map((s) => s.place)}
          selectedId={current?.place.id}
          onSelect={(placeId) => goTo(stops.findIndex((s) => s.place.id === placeId))}
          showsUserLocation={location.status === 'granted'}
          padding={{ top: insets.top + 56, bottom: 24 }}
        />
        <View
          pointerEvents="box-none"
          style={[
            styles.overlay,
            { top: insets.top + spacing.sm, left: spacing.sm, right: spacing.sm },
          ]}
        >
          <IconButton
            icon={ChevronLeft}
            tone="surface"
            label={t('common.back')}
            onPress={() => router.back()}
          />
          <IconButton icon={Share2} tone="surface" label={t('tours.share')} onPress={share} />
        </View>
      </View>

      <ScrollView
        style={[
          styles.sheet,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
          },
        ]}
        contentContainerStyle={{
          paddingTop: spacing.lg,
          paddingBottom: footer + insets.bottom + spacing.lg,
          gap: spacing.lg,
        }}
      >
        <Appear index={0} style={{ paddingHorizontal: spacing.lg, gap: spacing.xs }}>
          <AppText variant="title" accessibilityRole="header">
            {tour.title}
          </AppText>
          <TourMeta tour={tour} />
          <AppText variant="caption" muted>
            {t('tours.stopOf', { current: active + 1, total: stops.length })}
          </AppText>
        </Appear>

        <ScrollView
          ref={cards}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={CARD_WIDTH + spacing.md}
          decelerationRate="fast"
          contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
        >
          {stops.map((stop, i) => {
            const isActive = i === active;
            return (
              <Pressable
                key={stop.place.id}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={`${t('tours.stopOf', { current: stop.position, total: stops.length })}: ${stop.place.name}`}
                onPress={() => goTo(i, false)}
                style={[
                  styles.stopCard,
                  {
                    width: CARD_WIDTH,
                    borderRadius: radius.lg,
                    padding: spacing.md,
                    gap: spacing.sm,
                    backgroundColor: colors.surface,
                    borderColor: isActive ? colors.primary : colors.border,
                  },
                ]}
              >
                <View style={[styles.row, { gap: spacing.sm }]}>
                  <View style={[styles.number, { backgroundColor: colors.primary }]}>
                    <AppText variant="small" style={{ color: colors.onPrimary }}>
                      {stop.position}
                    </AppText>
                  </View>
                  <AppText variant="label" numberOfLines={1} style={styles.flex}>
                    {stop.place.name}
                  </AppText>
                </View>
                <AppText variant="caption" muted numberOfLines={3}>
                  {stop.note || stop.place.locationHint || ''}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>

        {tour.description ? (
          <View style={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}>
            <AppText variant="heading" accessibilityRole="header">
              {t('tours.about')}
            </AppText>
            <AppText muted selectable>
              {tour.description}
            </AppText>
          </View>
        ) : null}

        <View style={{ paddingHorizontal: spacing.lg }}>
          <ReviewSection target={{ type: 'TOUR', id: tour.id }} title={tour.title} />
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.md,
            paddingBottom: Math.max(insets.bottom, spacing.md),
            gap: spacing.md,
          },
        ]}
      >
        {started && current ? (
          <>
            <View style={{ gap: spacing.xs }}>
              <AppText variant="small" style={{ color: colors.primary }}>
                {t('tours.stopOf', { current: active + 1, total: stops.length })}
              </AppText>
              <AppText variant="heading" numberOfLines={1}>
                {current.place.name}
              </AppText>
              {current.note ? (
                <AppText variant="caption" muted numberOfLines={2}>
                  {current.note}
                </AppText>
              ) : null}
            </View>
            <View style={[styles.row, { gap: spacing.sm }]}>
              <Button
                variant="tonal"
                label={t('tours.previous')}
                disabled={active === 0}
                onPress={() => goTo(active - 1)}
              />
              <IconButton
                icon={Navigation}
                tone="muted"
                color={colors.primary}
                label={t('tours.directions')}
                onPress={() => void Linking.openURL(walkingDirectionsUrl(current.place))}
              />
              <View style={styles.flex}>
                <Button
                  fullWidth
                  label={active === stops.length - 1 ? t('tours.finish') : t('tours.next')}
                  onPress={() => {
                    if (active < stops.length - 1) {
                      goTo(active + 1);
                    } else {
                      setStarted(false);
                      snackbar.show(t('tours.finished'));
                    }
                  }}
                />
              </View>
            </View>
          </>
        ) : (
          <Button
            fullWidth
            icon={Play}
            label={t('tours.start')}
            disabled={stops.length === 0}
            onPress={() => {
              setStarted(true);
              goTo(0);
            }}
          />
        )}
      </View>
    </View>
  );
}

function DetailSkeleton() {
  const { t } = useTranslation();
  const { spacing, radius } = useTheme();
  return (
    <View accessibilityLabel={t('common.loading')} style={{ padding: spacing.lg, gap: spacing.md }}>
      <Skeleton height={280} radius={radius.lg} />
      <Skeleton width="60%" height={28} />
      <Skeleton width="45%" />
      <Skeleton height={96} radius={radius.lg} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center' },
  overlay: { position: 'absolute', flexDirection: 'row', justifyContent: 'space-between' },
  sheet: { flex: 1, marginTop: -24, borderTopWidth: 1 },
  stopCard: { borderWidth: 1.5 },
  number: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopWidth: 1 },
});
