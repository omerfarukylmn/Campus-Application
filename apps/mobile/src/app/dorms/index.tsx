import { DORM_PRICE_BANDS } from '@kampus/shared';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  Heart,
  List,
  Map as MapIcon,
  SearchX,
  SlidersHorizontal,
} from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Appear,
  Button,
  EmptyState,
  ErrorState,
  FadeSwap,
  FilterChips,
  IconButton,
  ListGroup,
  ListRow,
  Segmented,
  Sheet,
  Switch,
  TopBar,
  toneColors,
} from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import { useAuth } from '@/core/auth/use-auth';
import {
  type DormFilters,
  type DormGender,
  type DormPriceBand,
  type DormType,
  useDorms,
} from '@/features/dorms/api';
import { DormCard, DormCardSkeleton } from '@/features/dorms/dorm-card';
import { DormMapView } from '@/features/dorms/dorm-map';
import { useTheme } from '@/theme';

type TypeFilter = 'all' | DormType;
type GenderFilter = 'all' | DormGender;
type Order = NonNullable<DormFilters['order']>;
type Mode = 'list' | 'map';
const BANDS: (DormPriceBand | 'all')[] = ['all', ...DORM_PRICE_BANDS.map((b) => b.key)];

/**
 * Yurt listesi ve harita görünümü — Sahibi: Üye 6 · Tasarım: design/make/src/kampus/Dorms.tsx → DormList
 * Tür (Segmented), aylık fiyat aralığı (çipler), cinsiyet / sıralama / kaydettiklerim (süzgeç sayfası).
 * KYK fiyatı tariften gelir; tarife resmî değilse üstte not görünür.
 */
export default function DormsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const { isSignedIn } = useAuth();
  const [type, setType] = useState<TypeFilter>('all');
  const [band, setBand] = useState(0);
  const [gender, setGender] = useState<GenderFilter>('all');
  const [order, setOrder] = useState<Order>('distance');
  const [saved, setSaved] = useState(false);
  const [view, setView] = useState<Mode>('list');
  const [sheet, setSheet] = useState(false);

  const price = BANDS[band];
  const filters: DormFilters = {
    type: type === 'all' ? undefined : type,
    gender: gender === 'all' ? undefined : gender,
    price: price === 'all' ? undefined : price,
    saved: saved || undefined,
    order: order === 'distance' ? undefined : order,
  };
  const query = useDorms(filters);
  const refresh = usePullToRefresh(query.refetch);
  const sheetActive = gender !== 'all' || order !== 'distance' || saved;
  const clear = () => {
    setType('all');
    setBand(0);
    setGender('all');
    setOrder('distance');
    setSaved(false);
  };
  const open = (id: string) => router.push({ pathname: '/dorms/[id]', params: { id } });

  const renderBody = () => {
    if (query.isPending) {
      return (
        <View style={{ gap: spacing.md, paddingHorizontal: spacing.lg }}>
          {[0, 1, 2].map((i) => (
            <DormCardSkeleton key={i} />
          ))}
        </View>
      );
    }
    if (query.isError) {
      return <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />;
    }
    const items = query.data.items;
    if (items.length === 0) {
      const onlySaved = saved && type === 'all' && band === 0 && gender === 'all';
      return (
        <EmptyState
          icon={onlySaved ? Heart : SearchX}
          title={onlySaved ? t('dorms.emptySavedTitle') : t('dorms.emptyTitle')}
          description={onlySaved ? t('dorms.emptySavedText') : t('dorms.emptyText')}
          actionLabel={t('dorms.clearFilters')}
          onAction={clear}
        />
      );
    }
    const unofficial = items.some((d) => d.priceUnofficial);
    return (
      <FadeSwap value={view} style={styles.flex}>
        {(v) =>
          v === 'list' ? (
            <ScrollView
              contentContainerStyle={{
                paddingHorizontal: spacing.lg,
                paddingBottom: insets.bottom + spacing.xl,
                gap: spacing.md,
              }}
              refreshControl={
                <RefreshControl {...refresh} tintColor={colors.primary} colors={[colors.primary]} />
              }
            >
              <AppText variant="caption" muted>
                {t(order === 'price' ? 'dorms.countByPrice' : 'dorms.count', {
                  count: query.data.total,
                })}
              </AppText>
              {unofficial ? <UnofficialNote /> : null}
              {items.map((dorm, i) => (
                <Appear key={dorm.id} index={Math.min(i, 8)}>
                  <DormCard dorm={dorm} onPress={() => open(dorm.id)} />
                </Appear>
              ))}
              {query.hasNextPage ? (
                <Button
                  variant="text"
                  label={t('common.loadMore')}
                  loading={query.isFetchingNextPage}
                  onPress={() => void query.fetchNextPage()}
                />
              ) : null}
            </ScrollView>
          ) : (
            <DormMapView dorms={items} onOpen={open} />
          )
        }
      </FadeSwap>
    );
  };

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar
        title={t('dorms.title')}
        right={
          <IconButton
            icon={SlidersHorizontal}
            label={t('dorms.filters')}
            dot={sheetActive}
            onPress={() => setSheet(true)}
          />
        }
      />
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
        <Segmented
          items={[
            ['all', t('dorms.all')],
            ['KYK', t('dorms.types.KYK')],
            ['PRIVATE', t('dorms.types.PRIVATE')],
          ]}
          value={type}
          onChange={setType}
        />
      </View>
      <View style={[styles.row, { paddingVertical: spacing.md, paddingRight: spacing.lg }]}>
        <View style={styles.flex}>
          <FilterChips
            items={BANDS.map((b) => t(`dorms.priceBands.${b}`))}
            value={band}
            onChange={setBand}
          />
        </View>
        <View style={[styles.viewToggle, { marginLeft: spacing.sm }]}>
          <Segmented
            iconOnly
            items={[
              ['list', t('dorms.listView'), List],
              ['map', t('dorms.mapView'), MapIcon],
            ]}
            value={view}
            onChange={setView}
          />
        </View>
      </View>
      <View style={styles.flex}>{renderBody()}</View>

      <Sheet
        visible={sheet}
        onClose={() => setSheet(false)}
        title={t('dorms.filters')}
        footer={
          <View style={[styles.row, { gap: spacing.sm }]}>
            <View style={styles.flex}>
              <Button
                fullWidth
                variant="tonal"
                label={t('dorms.filterSheet.clear')}
                onPress={() => {
                  setGender('all');
                  setOrder('distance');
                  setSaved(false);
                }}
              />
            </View>
            <View style={styles.flex}>
              <Button
                fullWidth
                label={t('dorms.filterSheet.apply')}
                onPress={() => setSheet(false)}
              />
            </View>
          </View>
        }
      >
        <View style={{ gap: spacing.lg }}>
          <View style={{ gap: spacing.sm }}>
            <AppText variant="label">{t('dorms.filterSheet.gender')}</AppText>
            <Segmented
              items={[
                ['all', t('dorms.all')],
                ['FEMALE', t('dorms.genders.FEMALE')],
                ['MALE', t('dorms.genders.MALE')],
              ]}
              value={gender}
              onChange={setGender}
            />
          </View>
          <View style={{ gap: spacing.sm }}>
            <AppText variant="label">{t('dorms.filterSheet.order')}</AppText>
            <Segmented
              items={[
                ['distance', t('dorms.filterSheet.orderDistance')],
                ['price', t('dorms.filterSheet.orderPrice')],
              ]}
              value={order}
              onChange={setOrder}
            />
          </View>
          <ListGroup>
            <ListRow
              icon={Heart}
              title={t('dorms.filterSheet.saved')}
              subtitle={t('dorms.filterSheet.savedHelper')}
              trailing={
                <Switch
                  value={saved}
                  label={t('dorms.filterSheet.saved')}
                  onValueChange={(next) => {
                    if (next && !isSignedIn) {
                      setSheet(false);
                      router.push('/login');
                      return;
                    }
                    setSaved(next);
                  }}
                />
              }
            />
          </ListGroup>
        </View>
      </Sheet>
    </View>
  );
}

function UnofficialNote() {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const tone = toneColors(colors, 'warning');
  return (
    <View
      style={[
        styles.row,
        {
          backgroundColor: tone.bg,
          borderRadius: radius.md,
          padding: spacing.md,
          gap: spacing.sm,
          alignItems: 'flex-start',
        },
      ]}
    >
      <AlertTriangle size={16} color={tone.fg} />
      <AppText variant="caption" style={[styles.flex, { color: tone.fg }]}>
        {t('dorms.unofficialNote')}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center' },
  viewToggle: { width: 96 },
});
