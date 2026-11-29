import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  BedDouble,
  Clock,
  MapPin,
  Map as MapIcon,
  Navigation,
  Phone,
  Route,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Appear,
  Button,
  EmptyState,
  ErrorState,
  ListGroup,
  ListRow,
  Photo,
  Skeleton,
  TopBar,
  toneColors,
} from '@/components/ui';
import { ApiClientError } from '@/core/api/errors';
import { ReviewSection } from '@/features/comments/review-section';
import { useDormForPlace } from '@/features/dorms/api';
import { type PlaceDetail, usePlace } from '@/features/places/api';
import { CampusMap } from '@/features/places/campus-map';
import { PLACE_CATEGORY_STYLE } from '@/features/places/category';
import { walkFrom, walkingDirectionsUrl } from '@/features/places/format';
import { useUserLocation } from '@/features/places/use-user-location';
import { useTheme } from '@/theme';

const MAP_HEIGHT = 180;

/**
 * Mekan ayrıntısı — Sahibi: Üye 4 · Tasarım: Map.tsx → PlaceSheet
 * Küçük harita, saatler, telefon, fotoğraflar, geçen turlar ve yorumlar (comments → PLACE).
 */
export default function PlaceScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const query = usePlace(id);
  const gone = query.error instanceof ApiClientError && query.error.status === 404;

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar title={query.data?.name ?? t('places.detail.title')} />
      {query.isPending ? (
        <DetailSkeleton />
      ) : gone ? (
        <EmptyState
          icon={MapPin}
          title={t('places.detail.title')}
          description={t('places.detail.notFound')}
          actionLabel={t('places.showOnMap')}
          onAction={() => router.replace('/map')}
        />
      ) : query.isError ? (
        <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
      ) : (
        <Detail place={query.data} />
      )}
    </View>
  );
}

function Detail({ place }: { place: PlaceDetail }) {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing, radius } = useTheme();
  const location = useUserLocation();
  const dorm = useDormForPlace(place.id, place.category === 'DORM');
  const style = PLACE_CATEGORY_STYLE[place.category];
  const tone = toneColors(colors, style.tone);
  const Icon = style.icon;
  const walk = walkFrom(location.position, place);
  const meta = [t(`places.category.${place.category}`), walk ? t('places.walk', walk) : null]
    .filter(Boolean)
    .join(' · ');

  return (
    <ScrollView
      contentContainerStyle={{
        padding: spacing.lg,
        gap: spacing.xl,
        paddingBottom: insets.bottom + spacing.xl,
      }}
    >
      <Appear index={0} style={{ gap: spacing.lg }}>
        <View
          style={[styles.map, { borderRadius: radius.lg, backgroundColor: colors.surfaceMuted }]}
        >
          <CampusMap
            static
            initialCenter={place}
            points={[
              {
                id: place.id,
                lat: place.lat,
                lng: place.lng,
                label: place.name,
                category: place.category,
              },
            ]}
            selectedId={place.id}
            showsUserLocation={location.status === 'granted'}
          />
        </View>
        <View style={[styles.row, { gap: spacing.md }]}>
          <View style={[styles.icon, { backgroundColor: tone.bg }]}>
            <Icon size={22} color={tone.fg} />
          </View>
          <View style={styles.flex}>
            <AppText variant="title" accessibilityRole="header">
              {place.name}
            </AppText>
            <AppText variant="caption" muted>
              {meta}
            </AppText>
          </View>
        </View>
        <View style={[styles.row, { gap: spacing.sm }]}>
          <View style={styles.flex}>
            <Button
              fullWidth
              icon={Navigation}
              label={t('places.directions')}
              onPress={() => void Linking.openURL(walkingDirectionsUrl(place))}
            />
          </View>
          <Button
            variant="tonal"
            icon={MapIcon}
            label={t('places.showOnMap')}
            onPress={() => router.push({ pathname: '/map', params: { place: place.id } })}
          />
        </View>
      </Appear>

      {dorm.data ? (
        <Appear index={1}>
          <ListGroup>
            <ListRow
              icon={BedDouble}
              title={t('dorms.openDormPage')}
              subtitle={t('dorms.openDormPageText')}
              onPress={() => {
                if (dorm.data)
                  router.push({ pathname: '/dorms/[id]', params: { id: dorm.data.id } });
              }}
            />
          </ListGroup>
        </Appear>
      ) : null}

      {place.openingHours || place.locationHint || place.phone ? (
        <Appear index={1}>
          <ListGroup>
            {place.openingHours ? (
              <ListRow
                icon={Clock}
                title={place.openingHours}
                subtitle={t('places.detail.hours')}
              />
            ) : null}
            {place.locationHint ? (
              <ListRow
                icon={MapPin}
                title={place.locationHint}
                subtitle={t('places.detail.where')}
              />
            ) : null}
            {place.phone ? (
              <ListRow
                icon={Phone}
                title={place.phone}
                subtitle={t('places.detail.phone')}
                onPress={() =>
                  void Linking.openURL(`tel:${place.phone?.split('·')[0]?.replace(/[^0-9+]/g, '')}`)
                }
              />
            ) : null}
          </ListGroup>
        </Appear>
      ) : null}

      {place.description ? (
        <Appear index={2} style={{ gap: spacing.sm }}>
          <AppText variant="heading" accessibilityRole="header">
            {t('places.detail.about')}
          </AppText>
          <AppText muted selectable>
            {place.description}
          </AppText>
        </Appear>
      ) : null}

      {place.photos.length > 0 ? (
        <Appear index={3} style={{ gap: spacing.sm }}>
          <AppText variant="heading" accessibilityRole="header">
            {t('places.detail.photos')}
          </AppText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -spacing.lg }}
            contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}
          >
            {place.photos.map((uri) => (
              <Photo key={uri} uri={uri} alt={place.name} style={styles.photo} />
            ))}
          </ScrollView>
        </Appear>
      ) : null}

      {place.tours.length > 0 ? (
        <Appear index={4} style={{ gap: spacing.sm }}>
          <AppText variant="heading" accessibilityRole="header">
            {t('places.detail.tours')}
          </AppText>
          <ListGroup>
            {place.tours.map((tour) => (
              <ListRow
                key={tour.id}
                icon={Route}
                title={tour.title}
                onPress={() => router.push({ pathname: '/tours/[id]', params: { id: tour.id } })}
              />
            ))}
          </ListGroup>
        </Appear>
      ) : null}

      <Appear index={5}>
        <ReviewSection target={{ type: 'PLACE', id: place.id }} title={place.name} />
      </Appear>
    </ScrollView>
  );
}

function DetailSkeleton() {
  const { t } = useTranslation();
  const { spacing, radius } = useTheme();
  return (
    <View accessibilityLabel={t('common.loading')} style={{ padding: spacing.lg, gap: spacing.md }}>
      <Skeleton height={MAP_HEIGHT} radius={radius.lg} />
      <Skeleton width="70%" height={28} />
      <Skeleton width="40%" />
      <Skeleton height={48} radius={radius.pill} />
      <Skeleton height={140} radius={radius.lg} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center' },
  map: { height: MAP_HEIGHT, overflow: 'hidden' },
  icon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  photo: { width: 200, height: 120 },
});
