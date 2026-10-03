import * as Haptics from 'expo-haptics';
import type { Tabs } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import { CalendarDays, Circle, House, Map as MapIcon, Tag, UserRound } from 'lucide-react-native';
import { type ComponentProps, useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';
import { AppText } from './app-text';

export type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

/** Sekme adı → ikon. Ortadaki yükseltilmiş buton CENTER_ROUTE. */
const ICONS: Record<string, LucideIcon> = {
  index: House,
  events: CalendarDays,
  map: MapIcon,
  listings: Tag,
  profile: UserRound,
};
const CENTER_ROUTE = 'map';
const BAR_HEIGHT = 64;
const FAB = 64;

/**
 * Alt menü ekranın üstünde yüzer (içerik altından kayar). Sekme ekranları en alta bu kadar boşluk bırakmalı:
 * const bottom = useTabBarSpace();  →  contentContainerStyle={{ paddingBottom: bottom }}
 */
export function useTabBarSpace() {
  const insets = useSafeAreaInsets();
  return BAR_HEIGHT + insets.bottom + 16;
}

/**
 * Alt menü — Sahibi: Üye 1 (görünüm); sekme listesi ve sırası: Üye 4 ((tabs)/_layout.tsx)
 * surface zemin + üst border. Etkin sekme: ikon ve yazı primary, ikon hafif dolgulu.
 * Ortadaki Harita: 64 px primary daire, menü çizgisinden yarısı kadar yukarı taşar, primary ışıma.
 * Dokununca ikon 0,85 → yay; orta buton 0,92 → yay + ışıma bir kez nabız atar.
 */
export function TabBar({ state, descriptors, navigation, insets }: TabBarProps) {
  const { colors } = useTheme();
  const centerIndex = state.routes.findIndex((r) => r.name === CENTER_ROUTE);

  const pressHandlers = state.routes.map((route, index) => {
    const focused = state.index === index;
    return {
      onPress: () => {
        const event = navigation.emit({
          type: 'tabPress',
          target: route.key,
          canPreventDefault: true,
        });
        if (!focused && !event.defaultPrevented) {
          Haptics.selectionAsync().catch(() => undefined);
          navigation.navigate(route.name, route.params);
        }
      },
      onLongPress: () => navigation.emit({ type: 'tabLongPress', target: route.key }),
    };
  });
  const labelOf = (index: number) => {
    const route = state.routes[index];
    const title = route ? descriptors[route.key]?.options.title : undefined;
    return typeof title === 'string' ? title : (route?.name ?? '');
  };

  return (
    <View pointerEvents="box-none" style={styles.host}>
      <View
        style={[
          styles.bar,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            paddingBottom: insets.bottom,
          },
        ]}
      >
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const label = labelOf(index);
          const handlers = pressHandlers[index];
          if (!handlers) return null;
          if (index === centerIndex) {
            return (
              <Pressable
                key={route.key}
                accessible={false}
                onPress={handlers.onPress}
                style={styles.centerSlot}
              >
                <AppText variant="tab" style={{ color: colors.primary }}>
                  {label}
                </AppText>
              </Pressable>
            );
          }
          return (
            <TabItem
              key={route.key}
              label={label}
              icon={ICONS[route.name] ?? Circle}
              focused={focused}
              {...handlers}
            />
          );
        })}
      </View>
      {centerIndex >= 0 && pressHandlers[centerIndex] ? (
        <CenterButton
          label={labelOf(centerIndex)}
          icon={ICONS[CENTER_ROUTE] ?? Circle}
          focused={state.index === centerIndex}
          {...pressHandlers[centerIndex]}
        />
      ) : null}
    </View>
  );
}

interface ItemProps {
  label: string;
  icon: LucideIcon;
  focused: boolean;
  onPress: () => void;
  onLongPress: () => void;
}

function TabItem({ label, icon: Icon, focused, onPress, onLongPress }: ItemProps) {
  const { colors, typography, motion } = useTheme();
  const scale = useSharedValue(1);
  const on = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    on.set(withTiming(focused ? 1 : 0, { duration: motion.duration.fast }));
  }, [focused, on, motion.duration.fast]);

  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const labelStyle = useAnimatedStyle(() => ({
    color: interpolateColor(on.get(), [0, 1], [colors.textMuted, colors.primary]),
  }));

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={() => {
        scale.set(withTiming(motion.pressScale.tab, { duration: motion.duration.fast }));
      }}
      onPressOut={() => {
        scale.set(withSpring(1, motion.spring));
      }}
      style={styles.item}
    >
      <Animated.View style={iconStyle}>
        <Icon
          size={24}
          strokeWidth={focused ? 2.2 : 1.8}
          color={focused ? colors.primary : colors.text}
          fill={focused ? colors.primary : 'transparent'}
          fillOpacity={0.3}
        />
      </Animated.View>
      <Animated.Text numberOfLines={1} style={[typography.tab, styles.label, labelStyle]}>
        {label}
      </Animated.Text>
    </Pressable>
  );
}

function CenterButton({ label, icon: Icon, focused, onPress, onLongPress }: ItemProps) {
  const { colors, motion, isDark } = useTheme();
  const scale = useSharedValue(1);
  const pulse = useSharedValue(0);
  const glow = `0px 0px 24px ${colors.primary}${isDark ? '80' : '59'}`;

  const buttonStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const pulseStyle = useAnimatedStyle(() => ({
    opacity: pulse.value === 0 ? 0 : 0.6 * (1 - pulse.get()),
    transform: [{ scale: 1 + 0.5 * pulse.get() }],
  }));

  return (
    <View pointerEvents="box-none" style={styles.fabHost}>
      <Animated.View
        pointerEvents="none"
        style={[styles.fab, styles.abs, { backgroundColor: colors.primary }, pulseStyle]}
      />
      <Pressable
        accessibilityRole="tab"
        accessibilityLabel={label}
        accessibilityState={{ selected: focused }}
        onPress={() => {
          pulse.set(
            withSequence(
              withTiming(0.001, { duration: 0 }),
              withTiming(1, { duration: motion.duration.slow, easing: motion.easing.exit }),
              withTiming(0, { duration: 0 }),
            ),
          );
          onPress();
        }}
        onLongPress={onLongPress}
        onPressIn={() => {
          scale.set(withTiming(motion.pressScale.fab, { duration: motion.duration.fast }));
        }}
        onPressOut={() => {
          scale.set(withSpring(1, motion.spring));
        }}
      >
        <Animated.View
          style={[styles.fab, { backgroundColor: colors.primary, boxShadow: glow }, buttonStyle]}
        >
          <Icon
            size={28}
            strokeWidth={2}
            color={colors.onPrimary}
            fill={colors.onPrimary}
            fillOpacity={focused ? 0.3 : 0}
          />
        </Animated.View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  /** Yüzen menü: üstte orta butonun taşan yarısı kadar şeffaf alan, dokunuşlar içeriğe geçer */
  host: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: FAB / 2 },
  bar: { flexDirection: 'row', borderTopWidth: 1 },
  item: { flex: 1, height: BAR_HEIGHT, alignItems: 'center', justifyContent: 'center', gap: 4 },
  label: { paddingHorizontal: 4 },
  centerSlot: {
    flex: 1,
    height: BAR_HEIGHT,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 11,
  },
  fabHost: {
    position: 'absolute',
    top: 0,
    left: '50%',
    marginLeft: -FAB / 2,
    width: FAB,
    height: FAB,
  },
  fab: {
    width: FAB,
    height: FAB,
    borderRadius: FAB / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  abs: { position: 'absolute', top: 0, left: 0 },
});
