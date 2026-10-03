import { Text, type TextProps } from 'react-native';
import { type Theme, useTheme } from '@/theme';

type Variant = keyof Theme['typography'];

export interface AppTextProps extends TextProps {
  variant?: Variant;
  muted?: boolean;
}

/** Uygulamadaki tüm metinler bununla yazılır; yazı boyutu ve renk tokenlardan gelir. */
export function AppText({ variant = 'body', muted = false, style, ...rest }: AppTextProps) {
  const { colors, typography } = useTheme();
  return (
    <Text
      style={[typography[variant], { color: muted ? colors.textMuted : colors.text }, style]}
      {...rest}
    />
  );
}
