import { type ReactNode, useEffect, useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useTheme } from '@/theme';

export interface FadeSwapProps<T> {
  /** Bu değer değişince içerik değişir (ör. seçili sekme, filtre, liste/harita görünümü) */
  value: T;
  /** Gösterilecek içerik; geçiş sırasında eski değerle çizilmeye devam eder */
  children: (value: T) => ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * İçerik değişimi: eski içerik 150 ms'de solar, yenisi 200 ms'de belirir.
 * Sekme/filtre değişince listeyi sertçe değiştirmek yerine kullanın.
 */
export function FadeSwap<T>({ value, children, style }: FadeSwapProps<T>) {
  const { motion } = useTheme();
  const [shown, setShown] = useState(value);
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (Object.is(value, shown)) {
      opacity.set(withTiming(1, { duration: 200, easing: motion.easing.enter }));
      return;
    }
    const commit = () => setShown(value);
    opacity.set(
      withTiming(0, { duration: motion.duration.fast, easing: motion.easing.exit }, (done) => {
        if (done) scheduleOnRN(commit);
      }),
    );
  }, [value, shown, opacity, motion]);

  const fade = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return <Animated.View style={[style, fade]}>{children(shown)}</Animated.View>;
}
