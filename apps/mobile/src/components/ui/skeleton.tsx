import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { type DimensionValue, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/theme';

export interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  /** Köşe yarıçapı; varsayılan 12 (yuvarlak için height / 2 verin) */
  radius?: number;
}

/** Yükleniyor iskeleti: surfaceHigh zemin üzerinde soldan sağa yumuşak parıltı (1,6 sn) */
export function Skeleton({ width = '100%', height = 16, radius }: SkeletonProps) {
  const { colors, radius: r } = useTheme();
  const reduce = useReducedMotion();
  const [w, setW] = useState(0);
  const x = useSharedValue(0);

  useEffect(() => {
    if (reduce || !w) return;
    x.set(0);
    x.set(
      withRepeat(withTiming(1, { duration: 1600, easing: Easing.bezier(0.2, 0, 0, 1) }), -1, false),
    );
    return () => cancelAnimation(x);
  }, [reduce, w, x]);

  const shine = useAnimatedStyle(() => ({ transform: [{ translateX: (x.get() * 2 - 1) * w }] }));

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={[
        styles.root,
        { width, height, borderRadius: radius ?? r.md, backgroundColor: colors.surfaceHigh },
      ]}
    >
      {!reduce && w ? (
        <Animated.View style={[StyleSheet.absoluteFill, shine]}>
          <LinearGradient
            colors={['transparent', colors.surfaceMuted, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden' },
});
