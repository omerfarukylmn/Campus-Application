import { useColorScheme } from 'react-native';
import {
  type ColorTokens,
  controlHeight,
  darkColors,
  fontFamily,
  lightColors,
  minTouchSize,
  radius,
  shadows,
  spacing,
  typography,
} from './tokens';
import { motion } from './motion';

export interface Theme {
  colors: ColorTokens;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
  minTouchSize: number;
  controlHeight: number;
  motion: typeof motion;
  /** float: yüzen öğe gölgesi (koyu temada yok) */
  shadow: { float: string | undefined };
  isDark: boolean;
}

/** Açık/koyu temaya göre tokenları verir: const { colors, spacing } = useTheme(); */
export function useTheme(): Theme {
  const isDark = useColorScheme() === 'dark';
  return {
    colors: isDark ? darkColors : lightColors,
    spacing,
    radius,
    typography,
    minTouchSize,
    controlHeight,
    motion,
    shadow: isDark ? shadows.dark : shadows.light,
    isDark,
  };
}

export {
  controlHeight,
  darkColors,
  fontFamily,
  lightColors,
  minTouchSize,
  motion,
  radius,
  spacing,
  typography,
};
export type { ColorTokens };
