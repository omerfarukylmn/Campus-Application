import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme';
import { PressableScale } from './pressable-scale';

export interface CardProps {
  children: ReactNode;
  /** Verilirse kart dokunulabilir olur ve basınca 0,98'e küçülür */
  onPress?: () => void;
  accessibilityLabel?: string;
  /** İç boşluk (16 px); fotoğraflı kartlarda false verip içeriği kendiniz yerleştirin */
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Kart: surface zemin, 1 px border, 20 köşe, gölgesiz */
export function Card({ children, onPress, accessibilityLabel, padded = true, style }: CardProps) {
  const { colors, spacing, radius, motion } = useTheme();
  const base = [
    styles.base,
    {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: radius.lg,
      padding: padded ? spacing.lg : 0,
    },
    style,
  ];

  if (!onPress) return <View style={base}>{children}</View>;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      scaleTo={motion.pressScale.card}
      style={base}
    >
      {children}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: { borderWidth: 1, overflow: 'hidden' },
});
