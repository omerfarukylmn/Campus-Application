import { Check } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useTheme } from '@/theme';
import { enter } from './animations';
import { AppText } from './app-text';

export interface CheckboxProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  /** Kutunun yanındaki yazı; bağlantı vb. için öğe de verilebilir */
  children: ReactNode;
  error?: boolean;
  /** danger: hesap silme gibi onaylar */
  tone?: 'primary' | 'danger';
}

/** Onay kutusu: 22 px, 6 köşe; işaretlenince tik büyüyerek gelir */
export function Checkbox({ checked, onChange, children, error, tone = 'primary' }: CheckboxProps) {
  const { colors, spacing } = useTheme();
  const fill = tone === 'danger' ? colors.danger : colors.primary;
  const onFill = tone === 'danger' ? colors.surface : colors.onPrimary;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      style={[styles.row, { gap: spacing.md, paddingVertical: spacing.md }]}
    >
      <View
        style={[
          styles.box,
          checked
            ? { backgroundColor: fill, borderColor: fill }
            : { borderColor: error ? colors.danger : colors.outline },
        ]}
      >
        {checked ? (
          <Animated.View entering={enter.grow}>
            <Check size={16} strokeWidth={3} color={onFill} />
          </Animated.View>
        ) : null}
      </View>
      <View style={styles.flex}>
        {typeof children === 'string' ? <AppText variant="caption">{children}</AppText> : children}
      </View>
    </Pressable>
  );
}

/** Radyo işareti (tek seçimli listelerde satırın solunda) */
export function RadioMark({ selected, error }: { selected: boolean; error?: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.radio,
        { borderColor: selected ? colors.primary : error ? colors.danger : colors.outline },
      ]}
    >
      {selected ? (
        <Animated.View
          entering={enter.grow}
          style={[styles.radioDot, { backgroundColor: colors.primary }]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', minHeight: 48, alignSelf: 'stretch' },
  box: {
    marginTop: 1,
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
});
