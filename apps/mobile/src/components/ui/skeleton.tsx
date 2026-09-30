import { useEffect, useState } from 'react';
import { Animated, type DimensionValue } from 'react-native';
import { useTheme } from '@/theme';

export interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
}

/** Veri yüklenirken içeriğin yerini tutan yanıp sönen kutu. */
export function Skeleton({ width = '100%', height = 16 }: SkeletonProps) {
  const { colors, radius } = useTheme();
  const [opacity] = useState(() => new Animated.Value(0.5));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width,
        height,
        opacity,
        borderRadius: radius.sm,
        backgroundColor: colors.surfaceMuted,
      }}
    />
  );
}
