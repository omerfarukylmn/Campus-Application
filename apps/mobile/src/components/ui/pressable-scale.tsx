import type { ReactNode } from 'react';
import {
  type GestureResponderEvent,
  Pressable,
  type PressableProps,
  type StyleProp,
  StyleSheet,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface PressableScaleProps extends Omit<PressableProps, 'style' | 'children'> {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Basılıyken küçülme oranı; varsayılan buton oranı (0,96) */
  scaleTo?: number;
  /** Basılıyken üstüne gelen %12 opaklıkta renk katmanı (Material durum katmanı) */
  stateLayerColor?: string;
}

/**
 * Dokunulabilir her öğenin temeli: basınca 150 ms'de küçülür, bırakınca yayla yerine oturur.
 * Buton, kart, chip ve sekmeler bunu kullanır; ekranlarda doğrudan Pressable yerine tercih edin.
 */
export function PressableScale({
  children,
  style,
  scaleTo,
  stateLayerColor,
  onPressIn,
  onPressOut,
  disabled,
  ...rest
}: PressableScaleProps) {
  const { motion } = useTheme();
  const target = scaleTo ?? motion.pressScale.button;
  const scale = useSharedValue(1);
  const layer = useSharedValue(0);

  const scaleStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const layerStyle = useAnimatedStyle(() => ({ opacity: layer.get() * 0.12 }));

  const handleIn = (e: GestureResponderEvent) => {
    scale.set(
      withTiming(target, {
        duration: motion.duration.fast,
        easing: motion.easing.standard,
      }),
    );
    layer.set(withTiming(1, { duration: motion.duration.fast }));
    onPressIn?.(e);
  };
  const handleOut = (e: GestureResponderEvent) => {
    scale.set(withSpring(1, motion.spring));
    layer.set(withTiming(0, { duration: motion.duration.fast }));
    onPressOut?.(e);
  };

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={handleIn}
      onPressOut={handleOut}
      style={[stateLayerColor ? styles.clip : null, style, scaleStyle]}
    >
      {children}
      {stateLayerColor ? (
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: stateLayerColor }, layerStyle]}
        />
      ) : null}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
});
