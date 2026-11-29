import type { LatLng } from '@kampus/shared';
import { useRouter } from 'expo-router';
import { Clock, Navigation, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Linking, StyleSheet, View } from 'react-native';
import { AppText, Button, Card, IconButton, toneColors } from '@/components/ui';
import { useDormForPlace } from '@/features/dorms/api';
import { useTheme } from '@/theme';
import { type PlaceSummary, usePlace } from './api';
import { PLACE_CATEGORY_STYLE } from './category';
import { walkFrom, walkingDirectionsUrl } from './format';

/**
 * Haritada seçilen nokta — Tasarım: Map.tsx → PlaceSheet (özet). Sahibi: Üye 4
 * Ad, tür, yürüme mesafesi, saatler; Yol tarifi ve Ayrıntılar (yorumlar, fotoğraflar).
 * Yurt noktasında Ayrıntılar yerine yurdun sayfası açılır (dorms).
 */
export function PlaceCard({
  place,
  from,
  onClose,
  onDetails,
}: {
  place: PlaceSummary;
  from: LatLng | null;
  onClose: () => void;
  onDetails: () => void;
}) {
  const { t } = useTranslation();
  const { colors, spacing, shadow } = useTheme();
  const router = useRouter();
  const detail = usePlace(place.id);
  // Yurt noktası: "Ayrıntılar" yerine yurdun sayfası (fiyatlar, odalar, yorumlar)
  const dorm = useDormForPlace(place.id, place.category === 'DORM');
  const style = PLACE_CATEGORY_STYLE[place.category];
  const tone = toneColors(colors, style.tone);
  const Icon = style.icon;
  const walk = walkFrom(from, place);
  const meta = [
    t(`places.category.${place.category}`),
    walk ? t('places.walk', walk) : place.locationHint,
  ]
    .filter(Boolean)
    .join(' · ');
  const hours = detail.data?.openingHours;

  return (
    <Card style={shadow.float ? { boxShadow: shadow.float } : undefined}>
      <View style={[styles.row, { gap: spacing.md }]}>
        <View style={[styles.icon, { backgroundColor: tone.bg }]}>
          <Icon size={20} color={tone.fg} />
        </View>
        <View style={styles.flex}>
          <AppText variant="heading" numberOfLines={2} accessibilityRole="header">
            {place.name}
          </AppText>
          <AppText variant="caption" muted numberOfLines={1}>
            {meta}
          </AppText>
        </View>
        <IconButton icon={X} tone="muted" label={t('places.close')} onPress={onClose} />
      </View>
      {hours ? (
        <View style={[styles.row, { gap: spacing.sm, marginTop: spacing.sm }]}>
          <Clock size={16} color={colors.textMuted} />
          <AppText variant="caption" muted style={styles.flex} numberOfLines={2}>
            {hours}
          </AppText>
        </View>
      ) : null}
      <View style={[styles.row, { gap: spacing.sm, marginTop: spacing.md }]}>
        <View style={styles.flex}>
          <Button
            fullWidth
            icon={Navigation}
            label={t('places.directions')}
            onPress={() => void Linking.openURL(walkingDirectionsUrl(place))}
          />
        </View>
        {dorm.data ? (
          <Button
            variant="tonal"
            label={t('dorms.openDormPage')}
            onPress={() => {
              if (dorm.data) router.push({ pathname: '/dorms/[id]', params: { id: dorm.data.id } });
            }}
          />
        ) : (
          <Button variant="tonal" label={t('places.details')} onPress={onDetails} />
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, minWidth: 0 },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
