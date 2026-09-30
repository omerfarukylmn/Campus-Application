import { useColorScheme } from 'react-native';
import {
  type ColorTokens,
  darkColors,
  lightColors,
  minTouchSize,
  radius,
  spacing,
  typography,
} from './tokens';

export interface Theme {
  colors: ColorTokens;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
  minTouchSize: number;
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
    isDark,
  };
}

export { darkColors, lightColors, minTouchSize, radius, spacing, typography };
export type { ColorTokens };
