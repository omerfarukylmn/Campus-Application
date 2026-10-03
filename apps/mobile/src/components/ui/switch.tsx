import { Check } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/theme';

export interface SwitchProps {
  value: boolean;
  onValueChange: (next: boolean) => void;
  /** Ekran okuyucu açıklaması, ör. "Etkinlik hatırlatmaları" */
  label: string;
  disabled?: boolean;
}

/** Anahtar: topuz yayla kayıp büyür, zemin 150 ms'de renk değiştirir; açıkken topuzda tik var */
export function Switch({ value, onValueChange, label, disabled }: SwitchProps) {
  const { colors, motion } = useTheme();
  const pos = useSharedValue(value ? 1 : 0);
  const tint = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    pos.set(withSpring(value ? 1 : 0, motion.spring));
    tint.set(withTiming(value ? 1 : 0, { duration: motion.duration.fast }));
  }, [value, pos, tint, motion.spring, motion.duration.fast]);

  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(tint.get(), [0, 1], [colors.surfaceHigh, colors.primary]),
    borderColor: interpolateColor(tint.get(), [0, 1], [colors.outline, colors.primary]),
  }));
  const knob = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(tint.get(), [0, 1], [colors.outline, colors.onPrimary]),
    transform: [
      { translateX: interpolate(pos.get(), [0, 1], [0, 20]) },
      { scale: interpolate(pos.get(), [0, 1], [0.667, 1]) },
    ],
  }));
  const tick = useAnimatedStyle(() => ({ opacity: tint.get() }));

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      style={[styles.touch, disabled && styles.disabled]}
    >
      <Animated.View style={[styles.track, track]}>
        <Animated.View style={[styles.knob, knob]}>
          <Animated.View style={tick}>
            <Check size={14} strokeWidth={3} color={colors.primary} />
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  touch: { width: 60, height: 48, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.38 },
  track: {
    width: 52,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  knob: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
