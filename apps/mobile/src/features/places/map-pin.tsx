import { StyleSheet, View } from 'react-native';
import { AppText, toneColors } from '@/components/ui';
import { useTheme } from '@/theme';
import type { PlaceCategory } from './api';
import { PLACE_CATEGORY_STYLE } from './category';

const SIZE = 36;
const HIT = 52;
/** İsim etiketi: en fazla iki satır (small: 16 satır yüksekliği + iç boşluk) */
const LABEL_HEIGHT = 36;
const LABEL_WIDTH = 128;

/**
 * Haritadaki işaret — Tasarım: m3.tsx → MapMarker
 * Tür renginde daire ve simge; seçilince primary ve biraz büyük. number verilirse tur durağı.
 * label verilirse dairenin altında mekanın adı yazar. Daire yine görünümün tam ortasında kalır
 * (üstte etiket kadar boşluk), böylece haritadaki bağlantı noktası (anchor 0.5, 0.5) kaymaz.
 */
export function MapPin({
  category,
  active,
  number,
  label,
}: {
  category?: PlaceCategory;
  active?: boolean;
  number?: number;
  label?: string;
}) {
  const { colors, shadow, radius, spacing } = useTheme();
  const style = PLACE_CATEGORY_STYLE[category ?? 'OTHER'];
  const tone = toneColors(colors, style.tone);
  const size = active ? SIZE + 8 : SIZE;
  const bg = active ? colors.primary : number !== undefined ? colors.surface : tone.bg;
  const fg = active ? colors.onPrimary : number !== undefined ? colors.primary : tone.fg;
  const Icon = style.icon;
  const pin = (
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
  if (!label) return pin;
  return (
    <View style={styles.labelled}>
      <View style={styles.labelArea} />
      {pin}
      <View style={styles.labelArea}>
        <View
          style={[
            styles.label,
            {
              backgroundColor: active ? colors.primary : colors.surface,
              borderRadius: radius.sm,
              paddingHorizontal: spacing.xs,
              borderColor: active ? colors.primary : colors.border,
            },
          ]}
        >
          <AppText
            variant="small"
            numberOfLines={2}
            style={[styles.labelText, { color: active ? colors.onPrimary : colors.text }]}
          >
            {label}
          </AppText>
        </View>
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
  hit: { width: HIT, height: HIT, alignItems: 'center', justifyContent: 'center' },
  labelled: { width: LABEL_WIDTH, height: HIT + LABEL_HEIGHT * 2, alignItems: 'center' },
  labelArea: { height: LABEL_HEIGHT, width: LABEL_WIDTH, alignItems: 'center' },
  label: {
    maxWidth: LABEL_WIDTH,
    paddingVertical: 1,
    marginTop: -6,
    borderWidth: StyleSheet.hairlineWidth,
  },
  labelText: { textAlign: 'center' },
  circle: { alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2 },
});
