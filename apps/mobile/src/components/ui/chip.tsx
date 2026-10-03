import type { LucideIcon } from 'lucide-react-native';
import { Check } from 'lucide-react-native';
import { useEffect } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/theme';
import { enter } from './animations';
import { PressableScale } from './pressable-scale';

export interface ChipProps {
  label: string;
  selected?: boolean;
  /** Seçili değilken soldaki ikon; seçiliyken yerine tik gelir */
  icon?: LucideIcon;
  onPress?: () => void;
}

/** Filtre chip'i: zemin 250 ms'de değişir, tik soldan kayarak gelir. Görünen 36 px, dokunma alanı 44 px. */
export function Chip({ label, selected = false, icon: Icon, onPress }: ChipProps) {
  const { colors, spacing, typography, motion } = useTheme();
  const on = useSharedValue(selected ? 1 : 0);

  useEffect(() => {
    on.set(
      withTiming(selected ? 1 : 0, {
        duration: motion.duration.normal,
        easing: motion.easing.standard,
      }),
    );
  }, [selected, on, motion.duration.normal, motion.easing.standard]);

  const boxStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(on.get(), [0, 1], ['transparent', colors.secondaryContainer]),
    borderColor: interpolateColor(on.get(), [0, 1], [colors.outline, colors.secondaryContainer]),
  }));
  const textStyle = useAnimatedStyle(() => ({
    color: interpolateColor(on.get(), [0, 1], [colors.textMuted, colors.onSecondaryContainer]),
  }));

  const iconColor = selected ? colors.onSecondaryContainer : colors.textMuted;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={{ top: 4, bottom: 4 }}
      style={styles.touch}
    >
      <Animated.View
        style={[
          styles.chip,
          {
            paddingLeft: selected || Icon ? spacing.sm + 2 : spacing.md + 2,
            paddingRight: spacing.md + 2,
            gap: 6,
          },
          boxStyle,
        ]}
      >
        {selected ? (
          <Animated.View entering={enter.slideLeft()}>
            <Check size={16} strokeWidth={2.4} color={iconColor} />
          </Animated.View>
        ) : Icon ? (
          <Icon size={16} color={iconColor} />
        ) : null}
        <Animated.Text style={[typography.small, textStyle]} numberOfLines={1}>
          {label}
        </Animated.Text>
      </Animated.View>
    </PressableScale>
  );
}

export interface FilterChipsProps {
  items: string[];
  value: number;
  onChange: (index: number) => void;
  icons?: (LucideIcon | undefined)[];
}

/** Yatay kayan tek seçimli chip satırı; ekran kenarına kadar uzanır */
export function FilterChips({ items, value, onChange, icons }: FilterChipsProps) {
  const { spacing } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: spacing.lg }}
    >
      {items.map((label, i) => (
        <Chip
          key={label}
          label={label}
          icon={icons?.[i]}
          selected={value === i}
          onPress={() => onChange(i)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  touch: { height: 44, justifyContent: 'center' },
  chip: {
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
});
