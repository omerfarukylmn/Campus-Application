import type { LucideIcon } from 'lucide-react-native';
import { Check, LoaderCircle } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  Easing,
  cancelAnimation,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { type ColorTokens, useTheme } from '@/theme';
import { enter } from './animations';
import { AppText } from './app-text';
import { PressableScale } from './pressable-scale';

export type ButtonVariant = 'primary' | 'tonal' | 'outline' | 'text' | 'danger';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  /**
   * primary: dolu ana renk · tonal: açık ana renk zemin · outline: kenarlıklı
   * text: yalnızca yazı · danger: silme gibi geri alınamaz işlemler
   */
  variant?: ButtonVariant | 'secondary' | 'ghost';
  /** Yazının solundaki ikon (lucide-react-native) */
  icon?: LucideIcon;
  loading?: boolean;
  /** Başarı hali: zemin success rengine döner, yazının yerine tik (veya successLabel) gelir */
  success?: boolean;
  successLabel?: string;
  disabled?: boolean;
  /** Bulunduğu satırın tamamını kaplar */
  fullWidth?: boolean;
  accessibilityLabel?: string;
}

function palette(colors: ColorTokens, variant: ButtonVariant) {
  switch (variant) {
    case 'primary':
      return {
        bg: colors.primary,
        fg: colors.onPrimary,
        border: 'transparent',
        layer: colors.onPrimary,
      };
    case 'tonal':
      return {
        bg: colors.primaryContainer,
        fg: colors.onPrimaryContainer,
        border: 'transparent',
        layer: colors.primary,
      };
    case 'outline':
      return {
        bg: colors.background,
        fg: colors.primary,
        border: colors.outline,
        layer: colors.primary,
      };
    case 'text':
      return {
        bg: colors.background,
        fg: colors.primary,
        border: 'transparent',
        layer: colors.primary,
      };
    case 'danger':
      return {
        bg: colors.danger,
        fg: colors.surface,
        border: 'transparent',
        layer: colors.surface,
      };
  }
}

/** Eski adlar: secondary → tonal, ghost → text */
const normalize = (v: ButtonProps['variant']): ButtonVariant =>
  v === 'secondary' ? 'tonal' : v === 'ghost' ? 'text' : (v ?? 'primary');

/**
 * Buton: 48 px, hap şeklinde. Basınca 0,96 + yay, %12 durum katmanı.
 * Yükleniyor: yazı solar, yerine dönen gösterge gelir; genişlik değişmez.
 * Başarı: zemin success rengine geçer, tik işareti büyüyerek gelir.
 */
export function Button({
  label,
  onPress,
  variant: rawVariant,
  icon: Icon,
  loading = false,
  success = false,
  successLabel,
  disabled = false,
  fullWidth = false,
  accessibilityLabel,
}: ButtonProps) {
  const { t } = useTranslation();
  const { colors, spacing, controlHeight, motion } = useTheme();
  const variant = normalize(rawVariant);
  const p = palette(colors, variant);
  const inactive = disabled || loading || success;

  const successProgress = useSharedValue(success ? 1 : 0);
  const labelOpacity = useSharedValue(loading || success ? 0 : 1);
  const spin = useSharedValue(0);

  useEffect(() => {
    successProgress.set(withTiming(success ? 1 : 0, { duration: motion.duration.fast }));
    labelOpacity.set(withTiming(loading || success ? 0 : 1, { duration: motion.duration.fast }));
  }, [loading, success, successProgress, labelOpacity, motion.duration.fast]);

  useEffect(() => {
    if (!loading) {
      cancelAnimation(spin);
      spin.set(0);
      return;
    }
    spin.set(withRepeat(withTiming(360, { duration: 900, easing: Easing.linear }), -1, false));
  }, [loading, spin]);

  const bgStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(successProgress.get(), [0, 1], [p.bg, colors.success]),
    borderColor: interpolateColor(successProgress.get(), [0, 1], [p.border, colors.success]),
  }));
  const labelStyle = useAnimatedStyle(() => ({ opacity: labelOpacity.get() }));
  const spinStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.get()}deg` }] }));

  const fg = success ? colors.surface : p.fg;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      stateLayerColor={p.layer}
      style={[
        styles.base,
        {
          minHeight: controlHeight,
          paddingHorizontal: variant === 'text' ? spacing.md : spacing.xl,
          opacity: disabled ? 0.38 : 1,
        },
        fullWidth ? styles.full : null,
      ]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, styles.bg, bgStyle]} />
      <Animated.View style={[styles.row, { gap: spacing.sm }, labelStyle]}>
        {Icon ? <Icon size={20} color={fg} /> : null}
        <AppText variant="label" numberOfLines={1} style={{ color: fg }}>
          {label}
        </AppText>
      </Animated.View>
      {loading ? (
        <View style={styles.overlay} accessibilityLabel={t('common.loading')}>
          <Animated.View entering={enter.fade()} style={spinStyle}>
            <LoaderCircle size={22} color={p.fg} />
          </Animated.View>
        </View>
      ) : null}
      {success ? (
        <View
          style={[styles.overlay, styles.row, { gap: spacing.sm }]}
          accessibilityLabel={t('common.done')}
        >
          <Animated.View entering={enter.grow}>
            <Check size={successLabel ? 20 : 22} strokeWidth={2.6} color={colors.surface} />
          </Animated.View>
          {successLabel ? (
            <AppText variant="label" numberOfLines={1} style={{ color: colors.surface }}>
              {successLabel}
            </AppText>
          ) : null}
        </View>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    overflow: 'hidden',
  },
  bg: { borderRadius: 999, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  overlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  full: { alignSelf: 'stretch' },
});
