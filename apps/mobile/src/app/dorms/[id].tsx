import { formatDateTr } from '@kampus/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  BedDouble,
  ChevronLeft,
  Globe,
  Mail,
  MapPin,
  Pencil,
  Phone,
  RefreshCw,
} from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Appear,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  IconButton,
  ListGroup,
  ListRow,
  Photo,
  Rating,
  Skeleton,
  TopBar,
} from '@/components/ui';
import { ApiClientError } from '@/core/api/errors';
import { ReviewSection } from '@/features/comments/review-section';
import { type DormDetail, useDorm } from '@/features/dorms/api';
import { DormBadges } from '@/features/dorms/dorm-badges';
import { SaveButton } from '@/features/dorms/dorm-card';
import { AmenityGrid, KykTariffCard, NoPricesCard, RoomList } from '@/features/dorms/dorm-sections';
import { campusDistance } from '@/features/dorms/format';
import { CampusMap } from '@/features/places/campus-map';
import { walkingDirectionsUrl } from '@/features/places/format';
import { useTheme } from '@/theme';

const HERO = 280;
const MAP_HEIGHT = 160;

const telUrl = (phone: string) => `tel:${phone.replace(/[^0-9+]/g, '')}`;

/**
 * Yurt ayrıntısı — Sahibi: Üye 6 · Tasarım: design/make/src/kampus/Dorms.tsx → DormDetail
 * Fotoğraflar (yoksa harita), tür/cinsiyet/boş yer, puan, imkânlar, fiyatlar (KYK: tarife,
 * özel: oda tipleri), iletişim, konum ve yorumlar (comments → DORM).
 */
export default function DormScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const query = useDorm(id);
  const gone = query.error instanceof ApiClientError && query.error.status === 404;

  if (query.isSuccess) return <Detail dorm={query.data} />;
  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar title={t('dorms.detail.title')} />
      {query.isPending ? (
        <DetailSkeleton />
      ) : gone ? (
        <EmptyState
          icon={BedDouble}
          title={t('dorms.detail.title')}
          description={t('dorms.detail.notFound')}
          actionLabel={t('dorms.detail.backToList')}
          onAction={() => router.replace('/dorms')}
        />
      ) : (
        <ErrorState message={query.error?.message} onRetry={() => void query.refetch()} />
      )}
    </View>
  );
}

function Detail({ dorm }: { dorm: DormDetail }) {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing, radius } = useTheme();
  const hasPhotos = dorm.photos.length > 0;
  const call = () => dorm.phone && void Linking.openURL(telUrl(dorm.phone));
  const directions = () => void Linking.openURL(walkingDirectionsUrl(dorm));
  const meta = [
    t('dorms.fromCampus', { distance: campusDistance(dorm.distanceMeters) }),
    dorm.capacity
      ? t('dorms.detail.capacity', { value: dorm.capacity.toLocaleString('tr-TR') })
      : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}>
        <View style={[styles.hero, { backgroundColor: colors.surfaceMuted }]}>
          {hasPhotos ? (
            <Gallery name={dorm.name} photos={dorm.photos} />
          ) : (
            <CampusMap
              static
              initialCenter={dorm}
              points={[
                { id: dorm.id, lat: dorm.lat, lng: dorm.lng, label: dorm.name, category: 'DORM' },
              ]}
              selectedId={dorm.id}
            />
          )}
          <View
            pointerEvents="box-none"
            style={[styles.heroBar, { paddingTop: insets.top + spacing.sm, padding: spacing.sm }]}
          >
            <IconButton
              icon={ChevronLeft}
              tone="surface"
              label={t('common.back')}
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/dorms'))}
            />
            <SaveButton dorm={dorm} tone="surface" />
          </View>
        </View>

        <View style={{ padding: spacing.lg, gap: spacing.xl }}>
          <Appear index={0} style={{ gap: spacing.sm }}>
            <View style={[styles.row, { gap: spacing.xs, flexWrap: 'wrap' }]}>
              <DormBadges type={dorm.type} gender={dorm.gender} />
              {dorm.hasVacancy !== null ? (
                <Badge
                  label={
                    dorm.hasVacancy ? t('dorms.detail.vacancyYes') : t('dorms.detail.vacancyNo')
                  }
                  tone={dorm.hasVacancy ? 'success' : 'danger'}
                />
              ) : null}
            </View>
            <AppText variant="title" accessibilityRole="header">
              {dorm.name}
            </AppText>
            <View style={[styles.row, { gap: spacing.sm, flexWrap: 'wrap' }]}>
              {dorm.rating !== null ? <Rating value={dorm.rating} /> : null}
              <AppText variant="caption" muted>
                {[
                  dorm.rating !== null
                    ? t('dorms.detail.comments', { count: dorm.ratingCount })
                    : t('dorms.noRating'),
                  meta,
                ].join(' · ')}
              </AppText>
            </View>
            {dorm.type === 'PRIVATE' && dorm.pricesUpdatedAt ? (
              <View style={[styles.row, { gap: spacing.xs }]}>
                <RefreshCw size={12} color={colors.textMuted} />
                <AppText variant="caption" muted>
                  {t('dorms.detail.updated', { date: formatDateTr(dorm.pricesUpdatedAt) })}
                </AppText>
              </View>
            ) : null}
          </Appear>

          {dorm.canManage ? (
            <Appear index={1}>
              <Card style={{ gap: spacing.md }}>
                <AppText variant="caption" muted>
                  {t('dorms.detail.manageHint')}
                </AppText>
                <Button
                  variant="tonal"
                  icon={Pencil}
                  label={t('dorms.detail.manage')}
                  onPress={() =>
                    router.push({ pathname: '/dorms/edit/[id]', params: { id: dorm.id } })
                  }
                />
              </Card>
            </Appear>
          ) : null}

          {dorm.amenities.length > 0 ? (
            <Appear index={2} style={{ gap: spacing.md }}>
              <AppText variant="heading" accessibilityRole="header">
                {t('dorms.detail.amenities')}
              </AppText>
              <AmenityGrid amenities={dorm.amenities} />
            </Appear>
          ) : null}

          <Appear index={3} style={{ gap: spacing.md }}>
            <AppText variant="heading" accessibilityRole="header">
              {dorm.type === 'KYK' ? t('dorms.detail.fees') : t('dorms.detail.rooms')}
            </AppText>
            {dorm.type === 'KYK' && dorm.kykTariff ? (
              <KykTariffCard tariff={dorm.kykTariff} ownTier={dorm.kykTier} />
            ) : dorm.rooms.length > 0 ? (
              <RoomList rooms={dorm.rooms} />
            ) : (
              <NoPricesCard phone={dorm.phone} onCall={call} />
            )}
            {dorm.priceNote || (dorm.type === 'PRIVATE' && dorm.priceSource) ? (
              <AppText variant="caption" muted>
                {[
                  dorm.priceNote,
                  dorm.type === 'PRIVATE' && dorm.priceSource
                    ? t('dorms.detail.source', { source: dorm.priceSource })
                    : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </AppText>
            ) : null}
          </Appear>

          {dorm.description ? (
            <Appear index={4} style={{ gap: spacing.sm }}>
              <AppText variant="heading" accessibilityRole="header">
                {t('dorms.detail.about')}
              </AppText>
              <AppText muted selectable>
                {dorm.description}
              </AppText>
            </Appear>
          ) : null}

          <Appear index={5} style={{ gap: spacing.md }}>
            <AppText variant="heading" accessibilityRole="header">
              {t('dorms.detail.contact')}
            </AppText>
            <ListGroup>
              {dorm.phone ? (
                <ListRow
                  icon={Phone}
                  title={dorm.phone}
                  subtitle={t('dorms.detail.phone')}
                  onPress={call}
                />
              ) : null}
              {dorm.email ? (
                <ListRow
                  icon={Mail}
                  title={dorm.email}
                  subtitle={t('dorms.detail.email')}
                  onPress={() => void Linking.openURL(`mailto:${dorm.email}`)}
                />
              ) : null}
              {dorm.website ? (
                <ListRow
                  icon={Globe}
                  title={dorm.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                  subtitle={t('dorms.detail.website')}
                  onPress={() => dorm.website && void Linking.openURL(dorm.website)}
                />
              ) : null}
              <ListRow
                icon={MapPin}
                title={dorm.address ?? t('dorms.detail.location')}
                subtitle={t('dorms.detail.directions')}
                onPress={directions}
              />
            </ListGroup>
          </Appear>

          {hasPhotos ? (
            <Appear index={6} style={{ gap: spacing.md }}>
              <AppText variant="heading" accessibilityRole="header">
                {t('dorms.detail.location')}
              </AppText>
              <View
                style={[
                  styles.map,
                  { borderRadius: radius.lg, backgroundColor: colors.surfaceMuted },
                ]}
              >
                <CampusMap
                  static
                  initialCenter={dorm}
                  points={[
                    {
                      id: dorm.id,
                      lat: dorm.lat,
                      lng: dorm.lng,
                      label: dorm.name,
                      category: 'DORM',
                    },
                  ]}
                  selectedId={dorm.id}
                />
              </View>
            </Appear>
          ) : null}

          <Appear index={7}>
            <ReviewSection target={{ type: 'DORM', id: dorm.id }} title={dorm.name} />
          </Appear>
        </View>
      </ScrollView>
    </View>
  );
}

/** Fotoğraflar: yatay sayfalı kaydırma ve "2 / 4" sayacı */
function Gallery({ name, photos }: { name: string; photos: string[] }) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const { colors, spacing, radius } = useTheme();
  const [index, setIndex] = useState(0);
  return (
    <>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
      >
        {photos.map((uri, i) => (
          <Photo
            key={uri}
            uri={uri}
            radius={0}
            alt={t('dorms.detail.photoAlt', { name, index: i + 1 })}
            style={{ width, height: HERO }}
          />
        ))}
      </ScrollView>
      {photos.length > 1 ? (
        <View
          style={[
            styles.counter,
            {
              backgroundColor: colors.inverseSurface,
              borderRadius: radius.pill,
              paddingHorizontal: spacing.md,
              right: spacing.md,
              bottom: spacing.md,
            },
          ]}
        >
          <AppText variant="small" style={{ color: colors.inverseText }}>
            {t('dorms.detail.photoCount', { index: index + 1, count: photos.length })}
          </AppText>
        </View>
      ) : null}
    </>
  );
}

function DetailSkeleton() {
  const { t } = useTranslation();
  const { spacing, radius } = useTheme();
  return (
    <View accessibilityLabel={t('common.loading')} style={{ gap: spacing.md }}>
      <Skeleton height={HERO - 80} radius={0} />
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
        <Skeleton width={120} height={24} radius={radius.sm} />
        <Skeleton width="75%" height={28} />
        <Skeleton width="50%" />
        <Skeleton height={180} radius={radius.lg} />
        <Skeleton height={120} radius={radius.lg} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center' },
  hero: { height: HERO, overflow: 'hidden' },
  heroBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  counter: { position: 'absolute', height: 28, justifyContent: 'center' },
  map: { height: MAP_HEIGHT, overflow: 'hidden' },
});
