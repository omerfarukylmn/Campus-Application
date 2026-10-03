import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/theme';

export interface TabsProps<T extends string> {
  /** [kimlik, yazı] çiftleri */
  items: readonly (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
}

type Measure = Record<string, { x: number; w: number }>;

const update = (prev: Measure, id: string, x: number, w: number): Measure => {
  const old = prev[id];
  return old && old.x === x && old.w === w ? prev : { ...prev, [id]: { x, w } };
};

/** Alt çizgili sekmeler (bölüm geçişi): çizgi yeni sekmeye yayla kayar, genişliğini yazıya göre ayarlar */
export function Tabs<T extends string>({ items, value, onChange }: TabsProps<T>) {
  const { colors, spacing, motion } = useTheme();
  const [tabs, setTabs] = useState<Measure>({});
  const [labels, setLabels] = useState<Measure>({});
  const x = useSharedValue(0);
  const w = useSharedValue(0);

  useEffect(() => {
    const tab = tabs[value];
    const label = labels[value];
    if (!tab || !label) return;
    const nx = tab.x + label.x;
    if (w.get() === 0) {
      x.set(nx);
      w.set(label.w);
      return;
    }
    x.set(withSpring(nx, motion.spring));
    w.set(withSpring(label.w, motion.spring));
  }, [tabs, labels, value, x, w, motion.spring]);

  const bar = useAnimatedStyle(() => ({ width: w.get(), transform: [{ translateX: x.get() }] }));

  return (
    <View
      accessibilityRole="tablist"
      style={[styles.root, { borderBottomColor: colors.border, paddingHorizontal: spacing.lg }]}
    >
      {items.map(([id, label]) => (
        <Pressable
          key={id}
          accessibilityRole="tab"
          accessibilityState={{ selected: value === id }}
          onPress={() => onChange(id)}
          onLayout={(e) => {
            const l = e.nativeEvent.layout;
            setTabs((p) => update(p, id, l.x, l.width));
          }}
          style={styles.tab}
        >
          <View
            onLayout={(e) => {
              const l = e.nativeEvent.layout;
              setLabels((p) => update(p, id, l.x, l.width));
            }}
          >
            <TabLabel label={label} active={value === id} />
          </View>
        </Pressable>
      ))}
      <Animated.View style={[styles.bar, { backgroundColor: colors.primary }, bar]} />
    </View>
  );
}

function TabLabel({ label, active }: { label: string; active: boolean }) {
  const { colors, typography, motion } = useTheme();
  const fast = motion.duration.fast;
  const on = useDerivedValue(() => withTiming(active ? 1 : 0, { duration: fast }));
  const style = useAnimatedStyle(() => ({
    color: interpolateColor(on.get(), [0, 1], [colors.textMuted, colors.primary]),
  }));
  return (
    <Animated.Text numberOfLines={1} style={[typography.label, styles.label, style]}>
      {label}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  root: { flexDirection: 'row', borderBottomWidth: 1 },
  tab: { flex: 1, minWidth: 0, height: 48, alignItems: 'center', justifyContent: 'center' },
  label: { paddingHorizontal: 4 },
  bar: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    height: 3,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
});
