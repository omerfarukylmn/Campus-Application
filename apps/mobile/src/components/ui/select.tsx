import { ChevronDown } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated from 'react-native-reanimated';
import { useTheme } from '@/theme';
import { enter } from './animations';
import { AppText } from './app-text';
import { RadioMark } from './checkbox';
import { PressableScale } from './pressable-scale';
import { Sheet } from './sheet';

export interface SelectProps<T extends string> {
  label: string;
  /** [kimlik, yazı] çiftleri */
  options: readonly (readonly [T, string])[];
  value: T | undefined;
  onChange: (value: T) => void;
  /** Seçim yokken görünen yazı; varsayılan "Seç" */
  placeholder?: string;
  error?: string;
  disabled?: boolean;
}

/**
 * Seçim kutusu: TextField görünümünde; dokununca alt sayfada tek seçimli liste açılır,
 * seçince sayfa kapanır. Ör. bölüm, sınıf, ilan kategorisi.
 */
export function Select<T extends string>({
  label,
  options,
  value,
  onChange,
  placeholder,
  error,
  disabled = false,
}: SelectProps<T>) {
  const { t } = useTranslation();
  const { colors, spacing, radius, controlHeight, motion } = useTheme();
  const [open, setOpen] = useState(false);
  const selected = options.find(([id]) => id === value)?.[1];
  const shown = selected ?? placeholder ?? t('common.select');

  return (
    <View style={[styles.root, { gap: 6, opacity: disabled ? 0.38 : 1 }]}>
      <AppText variant="label">{label}</AppText>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${shown}`}
        accessibilityState={{ disabled, expanded: open }}
        disabled={disabled}
        scaleTo={motion.pressScale.card}
        onPress={() => setOpen(true)}
        style={[
          styles.box,
          {
            minHeight: controlHeight,
            borderRadius: radius.md,
            backgroundColor: colors.surfaceMuted,
            borderColor: error ? colors.danger : 'transparent',
            paddingLeft: spacing.lg,
            paddingRight: spacing.md,
            gap: spacing.sm,
          },
        ]}
      >
        <AppText numberOfLines={1} muted={!selected} style={styles.flex}>
          {shown}
        </AppText>
        <ChevronDown size={20} color={colors.textMuted} />
      </PressableScale>
      {error ? (
        <Animated.View key={error} entering={enter.drop()}>
          <AppText variant="caption" style={{ color: colors.danger }}>
            {error}
          </AppText>
        </Animated.View>
      ) : null}

      <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
        {options.map(([id, text]) => (
          <Pressable
            key={id}
            accessibilityRole="radio"
            accessibilityState={{ selected: id === value }}
            onPress={() => {
              onChange(id);
              setOpen(false);
            }}
            style={({ pressed }) => [
              styles.option,
              {
                gap: spacing.md,
                paddingHorizontal: spacing.sm,
                borderRadius: radius.md,
                backgroundColor: pressed ? colors.surfaceMuted : 'transparent',
              },
            ]}
          >
            <RadioMark selected={id === value} />
            <AppText style={styles.flex}>{text}</AppText>
          </Pressable>
        ))}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignSelf: 'stretch' },
  box: { flexDirection: 'row', alignItems: 'center', borderWidth: 2 },
  flex: { flex: 1 },
  option: { minHeight: 52, flexDirection: 'row', alignItems: 'center' },
});
