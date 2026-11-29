import type { LucideIcon } from 'lucide-react-native';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, TextInput, type TextInputProps, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/theme';
import { enter } from './animations';
import { AppText } from './app-text';

export interface TextFieldProps extends Omit<TextInputProps, 'style' | 'placeholderTextColor'> {
  label?: string;
  /** Hata mesajı; verilince çerçeve danger olur, kutu sallanır, yazı aşağı kayarak gelir */
  error?: string;
  /** Mesaj göstermeden kırmızı çerçeve (hata mesajı formun üstündeki Banner'daysa) */
  invalid?: boolean;
  /** Hata yokken altta gösterilen yardımcı yazı */
  helper?: string;
  leading?: LucideIcon;
  /** Sağ taraftaki öğe (ör. şifre göster butonu) */
  trailing?: ReactNode;
  disabled?: boolean;
  /** Aynı hata tekrar oluştuğunda (ör. "Giriş yap"a yeniden basıldı) sallanmanın tekrar oynaması için artırın */
  shakeKey?: number;
}

/**
 * Metin kutusu: 48 px, surfaceMuted dolgulu, kenarlıksız.
 * Odakta 2 px primary çerçeve 150 ms'de belirir; hatada 2 px danger çerçeve + 300 ms sallanma.
 */
export function TextField({
  label,
  error,
  invalid = false,
  helper,
  leading: Leading,
  trailing,
  disabled = false,
  shakeKey,
  onFocus,
  onBlur,
  ...input
}: TextFieldProps) {
  const { colors, spacing, radius, typography, controlHeight, motion } = useTheme();
  const [focused, setFocused] = useState(false);
  const ring = useSharedValue(0);
  const shake = useSharedValue(0);
  const failed = !!error || invalid;
  const prev = useRef({ failed, error, shakeKey });

  useEffect(() => {
    ring.set(withTiming(failed ? 2 : focused ? 1 : 0, { duration: motion.duration.fast }));
  }, [failed, focused, ring, motion.duration.fast]);

  useEffect(() => {
    const changed =
      failed !== prev.current.failed ||
      error !== prev.current.error ||
      shakeKey !== prev.current.shakeKey;
    if (failed && changed) {
      const d = { duration: 60 };
      shake.set(
        withSequence(
          withTiming(-6, d),
          withTiming(6, d),
          withTiming(-4, d),
          withTiming(3, d),
          withTiming(0, d),
        ),
      );
    }
    prev.current = { failed, error, shakeKey };
  }, [failed, error, shakeKey, shake]);

  const boxStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(
      ring.get(),
      [0, 1, 2],
      ['transparent', colors.primary, colors.danger],
    ),
    transform: [{ translateX: shake.get() }],
  }));

  return (
    <View style={[styles.root, { gap: 6, opacity: disabled ? 0.38 : 1 }]}>
      {label ? <AppText variant="label">{label}</AppText> : null}
      <Animated.View
        style={[
          styles.box,
          {
            minHeight: controlHeight,
            borderRadius: radius.md,
            backgroundColor: colors.surfaceMuted,
            paddingLeft: spacing.lg,
            paddingRight: trailing ? spacing.xs : spacing.lg,
            gap: spacing.sm,
          },
          input.multiline && styles.boxMultiline,
          boxStyle,
        ]}
      >
        {Leading ? <Leading size={20} color={colors.textMuted} /> : null}
        <TextInput
          {...input}
          editable={!disabled && input.editable !== false}
          accessibilityLabel={input.accessibilityLabel ?? label}
          placeholderTextColor={colors.textMuted}
          cursorColor={colors.primary}
          selectionColor={colors.primary}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            styles.input,
            typography.body,
            { color: colors.text },
            input.multiline && styles.multiline,
          ]}
        />
        {trailing}
      </Animated.View>
      {error ? (
        <Animated.View key={error} entering={enter.drop()}>
          <AppText variant="caption" style={{ color: colors.danger }}>
            {error}
          </AppText>
        </Animated.View>
      ) : helper ? (
        <AppText variant="caption" muted>
          {helper}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignSelf: 'stretch' },
  box: { flexDirection: 'row', alignItems: 'center', borderWidth: 2 },
  // Web'de tarayıcının kendi odak çerçevesi çizilmesin; alanın odak kenarlığı zaten var
  input: {
    flex: 1,
    paddingVertical: 12,
    ...(Platform.OS === 'web' ? { outlineWidth: 0 } : null),
  },
  // Çok satırlı kutu (multiline): en az 5 satır yüksekliğinde, yazı üstten başlar
  boxMultiline: { alignItems: 'flex-start' },
  multiline: { minHeight: 120, textAlignVertical: 'top' },
});
