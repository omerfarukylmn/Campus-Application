import { foldSearchText, PLACE_CATEGORIES } from '@kampus/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { BedDouble, Locate, MapPinOff, Route, SearchX } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Button,
  Card,
  ErrorState,
  FilterChips,
  IconButton,
  ListGroup,
  ListRow,
  SearchBar,
  Skeleton,
  toneColors,
  useTabBarSpace,
} from '@/components/ui';
import { type PlaceCategory, type PlaceSummary, usePlaces } from '@/features/places/api';
import { CampusMap } from '@/features/places/campus-map';
import type { CampusMapHandle, MapPoint } from '@/features/places/campus-map.types';
import { PLACE_CATEGORY_STYLE } from '@/features/places/category';
import { PlaceCard } from '@/features/places/place-card';
import { useUserLocation } from '@/features/places/use-user-location';
import { useTheme } from '@/theme';

type Layer = 'all' | PlaceCategory;
const LAYERS: Layer[] = ['all', ...PLACE_CATEGORIES];
/** Üstteki arama + katman satırının yüksekliği (harita odak boşluğu) */
const TOP_CONTROLS = 128;

const toPoint = (p: PlaceSummary): MapPoint => ({
  id: p.id,
  lat: p.lat,
  lng: p.lng,
  label: p.name,
  category: p.category,
});

/**
 * Kampüs haritası — Sahibi: Üye 4 · Tasarım: design/make/src/kampus/Map.tsx → MapTab
 * Katmanlar (tür süzgeci), arama, seçilen noktanın kartı, konumum ve turlara kısa yol.
 * /map?place=<id> ile açılırsa o nokta seçili gelir (arama sonuçları ve yorumlar buraya bağlanır).
 */
export default function MapScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tabBar = useTabBarSpace();
  const { colors, spacing, radius } = useTheme();
  const params = useLocalSearchParams<{ place?: string }>();
  const query = usePlaces();
  const location = useUserLocation();
  const map = useRef<CampusMapHandle>(null);
  const [layer, setLayer] = useState<Layer>('all');
  const [text, setText] = useState('');
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const [askLocation, setAskLocation] = useState(false);

  const places = query.data ?? [];
  const visible = places.filter((p) => layer === 'all' || p.category === layer);
  const selected = places.find((p) => p.id === selectedId);
  const needle = foldSearchText(text.trim());
  const results = needle
    ? places.filter((p) => foldSearchText(`${p.name} ${p.locationHint ?? ''}`).includes(needle))
    : [];

  const select = (place: PlaceSummary) => {
    Keyboard.dismiss();
    setText('');
    setSelectedId(place.id);
    if (layer !== 'all' && layer !== place.category) setLayer('all');
    map.current?.focus(place);
  };

  // Arama sonucundan gelindiyse (/map?place=<id>) o noktayı seç; parametre bir kez işlenir
  const target = params.place ? places.find((p) => p.id === params.place) : undefined;
  const [handled, setHandled] = useState<string | undefined>();
  if (target && handled !== target.id) {
    setHandled(target.id);
    setSelectedId(target.id);
    setLayer('all');
  } else if (!params.place && handled) {
    setHandled(undefined);
  }
  useEffect(() => {
    if (!target) return;
    map.current?.focus(target);
    router.setParams({ place: undefined });
  }, [target, router]);

  const locate = async () => {
    const position = await location.request();
    if (position) {
      setAskLocation(false);
      map.current?.focus(position);
    } else {
      setAskLocation(true);
    }
  };

  const changeLayer = (next: Layer) => {
    setLayer(next);
    setSelectedId(undefined);
    const points = places.filter((p) => next === 'all' || p.category === next);
    map.current?.fit(points);
  };

  const bottomCard = selected ? 196 : 0;
  const layerLabel = (l: Layer) => (l === 'all' ? t('places.all') : t(`places.categories.${l}`));

  return (
    <View style={[styles.flex, { backgroundColor: colors.surfaceMuted }]}>
      <CampusMap
        ref={map}
        points={visible.map(toPoint)}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onMapPress={() => {
          Keyboard.dismiss();
          setSelectedId(undefined);
        }}
        showsUserLocation={location.status === 'granted'}
        padding={{ top: insets.top + TOP_CONTROLS, bottom: tabBar + bottomCard }}
      />

      <View
        pointerEvents="box-none"
        style={[styles.top, { paddingTop: insets.top + spacing.sm, gap: spacing.sm }]}
      >
        <View style={{ paddingHorizontal: spacing.lg }}>
          <SearchBar
            floating
            placeholder={t('places.search')}
            value={text}
            onChangeText={setText}
          />
        </View>
        {query.isPending ? (
          <View style={[styles.row, { gap: spacing.sm, paddingHorizontal: spacing.lg }]}>
            {[72, 112, 84, 96].map((w) => (
              <Skeleton key={w} width={w} height={44} radius={radius.pill} />
            ))}
          </View>
        ) : (
          <FilterChips
            items={LAYERS.map(layerLabel)}
            icons={LAYERS.map((l) => (l === 'all' ? undefined : PLACE_CATEGORY_STYLE[l].icon))}
            value={LAYERS.indexOf(layer)}
            onChange={(i) => changeLayer(LAYERS[i] ?? 'all')}
          />
        )}
        {needle ? (
          <View style={{ paddingHorizontal: spacing.lg }}>
            <Card padded={false} style={{ maxHeight: 320, overflow: 'hidden' }}>
              {results.length === 0 ? (
                <View style={[styles.row, { gap: spacing.md, padding: spacing.lg }]}>
                  <SearchX size={22} color={colors.textMuted} />
                  <View style={styles.flex}>
                    <AppText variant="label">
                      {t('places.noResults', { query: text.trim() })}
                    </AppText>
                    <AppText variant="caption" muted>
                      {t('places.noResultsText')}
                    </AppText>
                  </View>
                </View>
              ) : (
                <ScrollView keyboardShouldPersistTaps="handled">
                  <ListGroup>
                    {results.slice(0, 20).map((place) => {
                      const style = PLACE_CATEGORY_STYLE[place.category];
                      return (
                        <ListRow
                          key={place.id}
                          icon={style.icon}
                          tone={style.tone}
                          title={place.name}
                          subtitle={place.locationHint ?? t(`places.category.${place.category}`)}
                          onPress={() => select(place)}
                        />
                      );
                    })}
                  </ListGroup>
                </ScrollView>
              )}
            </Card>
          </View>
        ) : null}
      </View>

      {query.isError ? (
        <View style={[styles.center, { paddingHorizontal: spacing.lg }]} pointerEvents="box-none">
          <Card>
            <ErrorState message={t('places.loadError')} onRetry={() => void query.refetch()} />
          </Card>
        </View>
      ) : null}

      <View
        pointerEvents="box-none"
        style={[styles.bottom, { bottom: tabBar, padding: spacing.lg, gap: spacing.md }]}
      >
        {!selected ? (
          <View style={[styles.fabs, { gap: spacing.sm }]}>
            <IconButton
              icon={BedDouble}
              tone="surface"
              label={t('dorms.title')}
              onPress={() => router.push('/dorms')}
            />
            <IconButton
              icon={Route}
              tone="surface"
              label={t('places.tours')}
              onPress={() => router.push('/tours')}
            />
            <IconButton
              icon={Locate}
              tone="surface"
              label={t('places.myLocation')}
              color={location.status === 'granted' ? colors.primary : undefined}
              onPress={() => void locate()}
            />
          </View>
        ) : null}
        {askLocation && !selected ? (
          <LocationDenied
            blocked={location.status === 'blocked'}
            onDismiss={() => setAskLocation(false)}
            onAllow={() =>
              location.status === 'blocked' ? location.openSettings() : void locate()
            }
          />
        ) : null}
        {selected ? (
          <PlaceCard
            place={selected}
            from={location.position}
            onClose={() => setSelectedId(undefined)}
            onDetails={() => router.push({ pathname: '/places/[id]', params: { id: selected.id } })}
          />
        ) : null}
      </View>
    </View>
  );
}

function LocationDenied({
  blocked,
  onDismiss,
  onAllow,
}: {
  blocked: boolean;
  onDismiss: () => void;
  onAllow: () => void;
}) {
  const { t } = useTranslation();
  const { colors, spacing, shadow } = useTheme();
  const tone = toneColors(colors, 'warning');
  return (
    <Card style={shadow.float ? { boxShadow: shadow.float } : undefined}>
      <View style={[styles.row, { gap: spacing.md, alignItems: 'flex-start' }]}>
        <View style={[styles.badge, { backgroundColor: tone.bg }]}>
          <MapPinOff size={22} color={tone.fg} />
        </View>
        <View style={styles.flex}>
          <AppText variant="heading">{t('places.location.deniedTitle')}</AppText>
          <AppText muted style={{ marginTop: spacing.xs }}>
            {t('places.location.deniedText')}
          </AppText>
        </View>
      </View>
      <View style={[styles.row, { gap: spacing.sm, marginTop: spacing.lg }]}>
        <View style={styles.flex}>
          <Button
            fullWidth
            variant="outline"
            label={t('places.location.notNow')}
            onPress={onDismiss}
          />
        </View>
        <View style={styles.flex}>
          <Button
            fullWidth
            icon={Locate}
            label={blocked ? t('places.location.openSettings') : t('places.location.allow')}
            onPress={onAllow}
          />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center' },
  top: { position: 'absolute', top: 0, left: 0, right: 0 },
  bottom: { position: 'absolute', left: 0, right: 0 },
  fabs: { alignSelf: 'flex-end' },
  center: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, justifyContent: 'center' },
  badge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
