import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme';

/** Dönem ilerlemesi: ince çubuk (0–1) */
export function ProgressBar({ value, height = 8 }: { value: number; height?: number }) {
  const { colors, radius } = useTheme();
  const percent = `${Math.round(Math.min(Math.max(value, 0), 1) * 100)}%` as const;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
      style={[
        styles.track,
        { height, borderRadius: radius.pill, backgroundColor: colors.surfaceMuted },
      ]}
    >
      <View
        style={{
          width: percent,
          height,
          borderRadius: radius.pill,
          backgroundColor: colors.primary,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { overflow: 'hidden', width: '100%' },
});
