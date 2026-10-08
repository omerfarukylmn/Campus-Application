import { BedDouble, ChevronRight, Star, X } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText, Card, IconButton, Photo, toneColors } from '@/components/ui';
import { CampusMap } from '@/features/places/campus-map';
import { useTheme } from '@/theme';
import type { DormSummary } from './api';
import { DormTypeBadge } from './dorm-badges';
import { campusDistance, priceRangeLabel } from './format';

const THUMB = 72;

/**
 * Yurtların harita görünümü — Tasarım: Dorms.tsx → DormList (harita)
 * İşarete dokununca altta yurdun özet kartı açılır; karta dokununca yurt sayfası.
 */
export function DormMapView({
  dorms,
  onOpen,
}: {
  dorms: DormSummary[];
  onOpen: (id: string) => void;
}) {
  const { spacing } = useTheme();
  const [selectedId, setSelectedId] = useState<string>();
  const selected = dorms.find((d) => d.id === selectedId);
  return (
    <View style={styles.flex}>
      <CampusMap
        points={dorms.map((d) => ({
          id: d.id,
          lat: d.lat,
          lng: d.lng,
          label: d.name,
          category: 'DORM' as const,
        }))}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onMapPress={() => setSelectedId(undefined)}
        initialFit={dorms}
        padding={{ top: spacing.lg, bottom: selected ? THUMB + spacing.xxl * 2 : spacing.lg }}
      />
      {selected ? (
        <View style={[styles.bottom, { padding: spacing.lg }]} pointerEvents="box-none">
          <DormMiniCard
            dorm={selected}
            onPress={() => onOpen(selected.id)}
            onClose={() => setSelectedId(undefined)}
          />
        </View>
      ) : null}
    </View>
  );
}

function DormMiniCard({
  dorm,
  onPress,
  onClose,
}: {
  dorm: DormSummary;
  onPress: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { colors, spacing, radius, shadow } = useTheme();
  const tone = toneColors(colors, dorm.type === 'KYK' ? 'primary' : 'neutral');
  const price = priceRangeLabel(dorm.price) ?? t('dorms.callForPrice');
  const meta = [
    dorm.rating !== null ? dorm.rating.toLocaleString('tr-TR', { maximumFractionDigits: 1 }) : null,
    t('dorms.fromCampus', { distance: campusDistance(dorm.distanceMeters) }),
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <Card
      onPress={onPress}
      padded={false}
      accessibilityLabel={`${dorm.name}, ${price}`}
      style={[
        styles.row,
        { padding: spacing.md, gap: spacing.md },
        shadow.float ? { boxShadow: shadow.float } : null,
      ]}
    >
      <View style={[styles.thumb, { borderRadius: radius.md, backgroundColor: tone.bg }]}>
        {dorm.coverUrl ? (
          <Photo uri={dorm.coverUrl} radius={radius.md} style={StyleSheet.absoluteFill} />
        ) : (
          <BedDouble size={28} color={tone.fg} />
        )}
      </View>
      <View style={[styles.flex, { gap: 2 }]}>
        <View style={styles.row}>
          <DormTypeBadge type={dorm.type} />
        </View>
        <AppText variant="label" numberOfLines={1}>
          {dorm.name}
        </AppText>
        <AppText variant="caption" muted numberOfLines={1}>
          {price}
          {dorm.priceUnofficial ? ` · ${t('dorms.unofficial')}` : ''}
        </AppText>
        <View style={[styles.row, { gap: 4 }]}>
          {dorm.rating !== null ? (
            <Star size={12} color={colors.warning} fill={colors.warning} />
          ) : null}
          <AppText variant="caption" numberOfLines={1}>
            {meta}
          </AppText>
        </View>
      </View>
      <View style={{ gap: spacing.xs, alignItems: 'center' }}>
        <IconButton icon={X} tone="muted" label={t('dorms.close')} onPress={onClose} />
        <ChevronRight size={18} color={colors.primary} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  thumb: {
    width: THUMB,
    height: THUMB,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
