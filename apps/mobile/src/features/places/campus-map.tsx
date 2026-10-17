import { CAMPUS_CENTER } from '@kampus/shared';
import { MapPinOff } from 'lucide-react-native';
import { useImperativeHandle, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { AppText } from '@/components/ui';
import { isExpoGoAndroid } from '@/core/runtime';
import { useTheme } from '@/theme';
import {
  CAMPUS_DELTA,
  type CampusMapProps,
  FOCUS_DELTA,
  LABEL_DELTA,
  LABEL_MAX_POINTS,
} from './campus-map.types';
import { MapPin } from './map-pin';

/**
 * Kampüs haritası (react-native-maps: iOS'ta Apple Haritalar, Android'de Google Haritalar).
 * Sahibi: Üye 4. Web önizlemesi için campus-map.web.tsx kullanılır.
 * Android'de Google Haritalar anahtarı EAS'te GOOGLE_MAPS_ANDROID_API_KEY ile verilir (app.config.ts).
 * Expo Go (Android) Google Haritalar'ı içermez; orada harita yerine kısa bir açıklama gösterilir.
 */
export function CampusMap({
  ref,
  points,
  selectedId,
  onSelect,
  onMapPress,
  route,
  showsUserLocation,
  padding = { top: 0, bottom: 0 },
  static: isStatic,
  initialCenter,
  initialFit,
  style,
}: CampusMapProps) {
  const { t } = useTranslation();
  const { colors, isDark, spacing } = useTheme();
  const map = useRef<MapView>(null);
  // Yakınlaşınca (veya az işaret varken) mekan adları işaretlerin altında yazar
  const [zoomedIn, setZoomedIn] = useState(initialCenter !== undefined);
  const labels = zoomedIn || points.length <= LABEL_MAX_POINTS;
  const center = initialCenter ?? CAMPUS_CENTER;
  const edge = { top: padding.top + 24, right: 48, bottom: padding.bottom + 24, left: 48 };

  const fit = (list: { lat: number; lng: number }[]) => {
    if (list.length === 0) return;
    map.current?.fitToCoordinates(
      list.map((p) => ({ latitude: p.lat, longitude: p.lng })),
      { edgePadding: edge, animated: true },
    );
  };

  useImperativeHandle(ref, () => ({
    focus: (point) =>
      map.current?.animateToRegion(
        {
          latitude: point.lat,
          longitude: point.lng,
          latitudeDelta: FOCUS_DELTA,
          longitudeDelta: FOCUS_DELTA,
        },
        350,
      ),
    fit,
  }));

  if (isExpoGoAndroid) {
    return (
      <View
        style={[
          StyleSheet.absoluteFill,
          styles.unavailable,
          {
            backgroundColor: colors.surfaceMuted,
            gap: spacing.sm,
            padding: spacing.xl,
            paddingTop: padding.top + spacing.xl,
            paddingBottom: padding.bottom + spacing.xl,
          },
          style,
        ]}
      >
        <MapPinOff size={32} color={colors.textMuted} />
        {isStatic ? null : (
          <>
            <AppText variant="label" style={styles.center}>
              {t('places.mapUnavailable.title')}
            </AppText>
            <AppText variant="caption" muted style={styles.center}>
              {t('places.mapUnavailable.text')}
            </AppText>
          </>
        )}
      </View>
    );
  }

  return (
    <MapView
      ref={map}
      style={[StyleSheet.absoluteFill, style]}
      initialRegion={{
        latitude: center.lat,
        longitude: center.lng,
        latitudeDelta: initialCenter ? FOCUS_DELTA : CAMPUS_DELTA,
        longitudeDelta: initialCenter ? FOCUS_DELTA : CAMPUS_DELTA,
      }}
      mapPadding={{ top: padding.top, right: 0, bottom: padding.bottom, left: 0 }}
      userInterfaceStyle={isDark ? 'dark' : 'light'}
      showsUserLocation={showsUserLocation}
      showsMyLocationButton={false}
      showsCompass={false}
      showsPointsOfInterests={false}
      toolbarEnabled={false}
      pitchEnabled={false}
      rotateEnabled={!isStatic}
      scrollEnabled={!isStatic}
      zoomEnabled={!isStatic}
      onMapReady={() => {
        if (initialFit) fit(initialFit);
      }}
      onRegionChangeComplete={(region) => setZoomedIn(region.latitudeDelta <= LABEL_DELTA)}
      onPress={(event) => {
        if (event.nativeEvent.action === 'marker-press') return;
        onMapPress?.();
      }}
    >
      {route && route.length > 1 ? (
        <Polyline
          coordinates={route.map((p) => ({ latitude: p.lat, longitude: p.lng }))}
          strokeColor={colors.primary}
          strokeWidth={4}
          lineCap="round"
          lineJoin="round"
        />
      ) : null}
      {points.map((point) => {
        const active = point.id === selectedId;
        const label = labels || active ? (point.name ?? point.label) : undefined;
        return (
          <Marker
            // Seçim veya etiket değişince yeniden çizilsin (Android özel işaretleri anlık görüntü olarak tutar)
            key={`${point.id}-${active ? 'on' : 'off'}-${label ? 'name' : 'icon'}`}
            identifier={point.id}
            coordinate={{ latitude: point.lat, longitude: point.lng }}
            anchor={{ x: 0.5, y: 0.5 }}
            accessibilityLabel={point.label}
            tracksViewChanges={Platform.OS === 'android'}
            zIndex={active ? 10 : (point.number ?? 1)}
            onPress={() => onSelect?.(point.id)}
          >
            <MapPin category={point.category} active={active} number={point.number} label={label} />
          </Marker>
        );
      })}
    </MapView>
  );
}

const styles = StyleSheet.create({
  unavailable: { alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
});
