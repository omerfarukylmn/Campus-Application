import { CAMPUS_CENTER, type LatLng } from '@kampus/shared';
import { useImperativeHandle, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';
import { useTheme } from '@/theme';
import {
  CAMPUS_DELTA,
  type CampusMapProps,
  FOCUS_DELTA,
  LABEL_MAX_POINTS,
} from './campus-map.types';
import { MapPin } from './map-pin';

/** Süsleme: yollar ve bina blokları (Tasarım: m3.tsx → BaseMap) */
const BLOCKS = [
  [8, 12, 14, 9],
  [38, 8, 16, 12],
  [70, 14, 12, 10],
  [10, 50, 12, 14],
  [40, 48, 14, 9],
  [72, 52, 14, 12],
  [36, 78, 16, 10],
] as const;

/**
 * Web önizlemesi için harita yerine çizim (react-native-maps web'de çalışmaz). Sahibi: Üye 4
 * İşaretler enlem/boylama göre kutuya yerleştirilir; telefonda gerçek harita (campus-map.tsx) açılır.
 */
export function CampusMap({
  ref,
  points,
  selectedId,
  onSelect,
  onMapPress,
  route,
  initialFit,
  initialCenter,
  padding = { top: 0, bottom: 0 },
  style,
}: CampusMapProps) {
  const { colors } = useTheme();
  const [size, setSize] = useState({ width: 0, height: 0 });

  useImperativeHandle(ref, () => ({ focus: () => undefined, fit: () => undefined }));

  // Telefondaki gibi: tur varsa duraklara sığdır, yoksa kampüs merkezi (dışarıdaki noktalar görünmez)
  const center = initialCenter ?? CAMPUS_CENTER;
  const half = (initialCenter ? FOCUS_DELTA : CAMPUS_DELTA) / 2;
  const fit: LatLng[] = initialFit?.length
    ? initialFit
    : route?.length
      ? route
      : [
          { lat: center.lat - half, lng: center.lng - half },
          { lat: center.lat + half, lng: center.lng + half },
        ];
  const lats = fit.map((p) => p.lat);
  const lngs = fit.map((p) => p.lng);
  const [minLat, maxLat] = [Math.min(...lats), Math.max(...lats)];
  const [minLng, maxLng] = [Math.min(...lngs), Math.max(...lngs)];
  const inside = (p: LatLng) =>
    p.lat >= minLat && p.lat <= maxLat && p.lng >= minLng && p.lng <= maxLng;
  const inner = {
    left: 40,
    top: padding.top + 40,
    width: Math.max(1, size.width - 80),
    height: Math.max(1, size.height - padding.top - padding.bottom - 80),
  };
  const project = (p: LatLng) => ({
    x: inner.left + ((p.lng - minLng) / (maxLng - minLng || 1)) * inner.width,
    y: inner.top + ((maxLat - p.lat) / (maxLat - minLat || 1)) * inner.height,
  });

  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.surfaceMuted }, style]}
      onLayout={(e) => setSize(e.nativeEvent.layout)}
    >
      <Pressable style={StyleSheet.absoluteFill} onPress={onMapPress} accessible={false}>
        <View
          style={[styles.blob, { backgroundColor: colors.successContainer, left: -24, top: 24 }]}
        />
        <View style={[styles.road, { left: '28%', width: 12, backgroundColor: colors.surface }]} />
        <View style={[styles.road, { left: '62%', width: 8, backgroundColor: colors.surface }]} />
        <View
          style={[styles.street, { top: '38%', height: 12, backgroundColor: colors.surface }]}
        />
        <View style={[styles.street, { top: '72%', height: 8, backgroundColor: colors.surface }]} />
        {BLOCKS.map(([l, t, w, h]) => (
          <View
            key={`${l}-${t}`}
            style={[
              styles.block,
              {
                left: `${l}%`,
                top: `${t}%`,
                width: `${w}%`,
                height: `${h}%`,
                backgroundColor: colors.surfaceHigh,
              },
            ]}
          />
        ))}
      </Pressable>
      {size.width > 0 && route && route.length > 1 ? (
        <Svg
          width={size.width}
          height={size.height}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        >
          <Polyline
            points={route
              .map(project)
              .map((p) => `${p.x},${p.y}`)
              .join(' ')}
            stroke={colors.primary}
            strokeWidth={4}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </Svg>
      ) : null}
      {size.width > 0
        ? points.filter(inside).map((point) => {
            const { x, y } = project(point);
            const active = point.id === selectedId;
            const label =
              active || points.length <= LABEL_MAX_POINTS ? (point.name ?? point.label) : undefined;
            // Etiketli işaret 128 × 124; daire yine (x, y) noktasında kalır
            const [half, top] = label ? [64, 62] : [26, 26];
            return (
              <Pressable
                key={point.id}
                accessibilityRole="button"
                accessibilityLabel={point.label}
                onPress={() => onSelect?.(point.id)}
                style={[styles.marker, { left: x - half, top: y - top, zIndex: active ? 10 : 1 }]}
              >
                <MapPin
                  category={point.category}
                  active={active}
                  number={point.number}
                  label={label}
                />
              </Pressable>
            );
          })
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  blob: { position: 'absolute', width: 112, height: 96, borderRadius: 28, opacity: 0.6 },
  road: { position: 'absolute', top: 0, bottom: 0 },
  street: { position: 'absolute', left: 0, right: 0 },
  block: { position: 'absolute', borderRadius: 8 },
  marker: { position: 'absolute' },
});
