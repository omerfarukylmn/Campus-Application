import type { LucideIcon } from 'lucide-react-native';
import { Check } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTheme } from '@/theme';
import { enter } from './animations';
import { AppText } from './app-text';

export interface SegmentedProps<T extends string> {
  /** [kimlik, yazı, ikon?] */
  items: readonly (readonly [T, string, LucideIcon?])[];
  value: T;
  onChange: (value: T) => void;
  /** Yalnız ikon göster (yazı ekran okuyucu için kalır) */
  iconOnly?: boolean;
}

/** Segment kontrol (2–3 seçenekli görünüm geçişi): seçili zemin seçenekler arasında yayla kayar */
export function Segmented<T extends string>({
  items,
  value,
  onChange,
  iconOnly,
}: SegmentedProps<T>) {
  const { colors, spacing, motion } = useTheme();
  const [width, setWidth] = useState(0);
  const index = Math.max(
    0,
    items.findIndex(([id]) => id === value),
  );
  const seg = width / items.length;
  const x = useSharedValue(0);

  useEffect(() => {
    if (!seg) return;
    x.set(withSpring(index * seg, motion.spring));
  }, [index, seg, x, motion.spring]);

  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));

  return (
    <View
      accessibilityRole="radiogroup"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.root, { borderColor: colors.outline }]}
    >
      {seg ? (
        <Animated.View
          style={[styles.thumb, { width: seg, backgroundColor: colors.secondaryContainer }, thumb]}
        />
      ) : null}
      {items.map(([id, label, Icon], i) => {
        const on = id === value;
        const fg = on ? colors.onSecondaryContainer : colors.text;
        return (
          <Pressable
            key={id}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={label}
            onPress={() => onChange(id)}
            style={[
              styles.option,
              { gap: 6, paddingHorizontal: spacing.sm },
              i > 0 && { borderLeftWidth: 1, borderLeftColor: colors.outline },
            ]}
          >
            {iconOnly && Icon ? (
              <Icon size={18} color={fg} />
            ) : on ? (
              <Animated.View entering={enter.slideLeft()}>
                <Check size={16} strokeWidth={2.4} color={fg} />
              </Animated.View>
            ) : Icon ? (
              <Icon size={16} color={fg} />
            ) : null}
            {!iconOnly ? (
              <AppText variant="small" numberOfLines={1} style={{ color: fg }}>
                {label}
              </AppText>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
    flexDirection: 'row',
    alignSelf: 'stretch',
  },
  thumb: { position: 'absolute', top: 0, bottom: 0, left: 0 },
  option: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
