import { StyleSheet, View } from 'react-native';
import { AppText, toneColors } from '@/components/ui';
import { useTheme } from '@/theme';
import type { PlaceCategory } from './api';
import { PLACE_CATEGORY_STYLE } from './category';

const SIZE = 36;

/**
 * Haritadaki işaret — Tasarım: m3.tsx → MapMarker
 * Tür renginde daire ve simge; seçilince primary ve biraz büyük. number verilirse tur durağı.
 */
export function MapPin({
  category,
  active,
  number,
}: {
  category?: PlaceCategory;
  active?: boolean;
  number?: number;
}) {
  const { colors, shadow } = useTheme();
  const style = PLACE_CATEGORY_STYLE[category ?? 'OTHER'];
  const tone = toneColors(colors, style.tone);
  const size = active ? SIZE + 8 : SIZE;
  const bg = active ? colors.primary : number !== undefined ? colors.surface : tone.bg;
  const fg = active ? colors.onPrimary : number !== undefined ? colors.primary : tone.fg;
  const Icon = style.icon;
  return (
    <View style={styles.hit}>
      <View
        style={[
          styles.circle,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: bg,
            borderColor: number !== undefined && !active ? colors.primary : colors.surface,
          },
          active && shadow.float ? { boxShadow: shadow.float } : null,
        ]}
      >
        {number !== undefined ? (
          <AppText variant="label" style={{ color: fg }}>
            {number}
          </AppText>
        ) : (
          <Icon size={active ? 20 : 18} color={fg} />
        )}
      </View>
    </View>
  );
}

/** Kullanıcının konumu (yalnızca web önizlemesinde; telefonda haritanın kendi noktası çizilir) */
export function UserDot() {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.dot,
        {
          backgroundColor: colors.primary,
          borderColor: colors.surface,
          boxShadow: `0 0 0 10px ${colors.primaryContainer}`,
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  hit: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  circle: { alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2 },
});
