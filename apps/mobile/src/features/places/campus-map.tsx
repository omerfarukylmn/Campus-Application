import { CAMPUS_CENTER } from '@kampus/shared';
import { useImperativeHandle, useRef } from 'react';
import { Platform, StyleSheet } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { useTheme } from '@/theme';
import { CAMPUS_DELTA, type CampusMapProps, FOCUS_DELTA } from './campus-map.types';
import { MapPin } from './map-pin';

/**
 * Kampüs haritası (react-native-maps: iOS'ta Apple Haritalar, Android'de Google Haritalar).
 * Sahibi: Üye 4. Web önizlemesi için campus-map.web.tsx kullanılır.
 * Not: Android mağaza sürümü için app.json → android.config.googleMaps.apiKey gerekir (EAS).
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
  const { colors, isDark } = useTheme();
  const map = useRef<MapView>(null);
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
        return (
          <Marker
            // Seçim değişince yeniden çizilsin (Android özel işaretleri anlık görüntü olarak tutar)
            key={`${point.id}-${active ? 'on' : 'off'}`}
            identifier={point.id}
            coordinate={{ latitude: point.lat, longitude: point.lng }}
            anchor={{ x: 0.5, y: 0.5 }}
            accessibilityLabel={point.label}
            tracksViewChanges={Platform.OS === 'android'}
            zIndex={active ? 10 : (point.number ?? 1)}
            onPress={() => onSelect?.(point.id)}
          >
            <MapPin category={point.category} active={active} number={point.number} />
          </Marker>
        );
      })}
    </MapView>
  );
}
