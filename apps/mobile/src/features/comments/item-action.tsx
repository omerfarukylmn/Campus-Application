import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';
import { AppText } from '@/components/ui';
import { useTheme } from '@/theme';

/** Yorum ve cevap altındaki küçük eylem: simge + yazı, en az 44 px dokunma alanı */
export function ItemAction({
  icon: Icon,
  label,
  onPress,
  active = false,
  accessibilityLabel,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  active?: boolean;
  accessibilityLabel?: string;
}) {
  const { colors, spacing, radius } = useTheme();
  const color = active ? colors.primary : colors.textMuted;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [
        styles.row,
        styles.action,
        {
          gap: 6,
          paddingHorizontal: spacing.md,
          borderRadius: radius.pill,
          backgroundColor: pressed ? colors.surfaceMuted : 'transparent',
        },
      ]}
    >
      <Icon size={16} color={color} fill={active ? color : 'transparent'} />
      <AppText variant="small" style={{ color }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  action: { minHeight: 44 },
});
