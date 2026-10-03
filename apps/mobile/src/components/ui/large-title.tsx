import { type ReactNode, useRef } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';
import { AppText } from './app-text';
import { useTabBarSpace } from './tab-bar';

export interface LargeTitleScreenProps {
  title: string;
  /** Başlığın sağındaki öğeler (arama, bildirim zili) */
  right?: ReactNode;
  /** Büyük başlığın altında, kaydırılan içeriğin başında duran öğe (ör. karşılama alanı, sekmeler) */
  header?: ReactNode;
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Kaydırma yönü bildirimi: aşağı kaydırınca false (ör. Fab'ı küçültmek için) */
  onScrollDirection?: (scrollingUp: boolean) => void;
}

/** 36 px kaydırınca büyük başlık üst bara küçülerek geçer */
const THRESHOLD = 36;

/**
 * Sekme ekranlarının kabı: büyük başlık (title stili) + kaydırınca küçülüp üst bara geçen başlık.
 * İçeriği children olarak verin; ekran kenar boşluğu (16) ve bölüm aralığı (24) hazır.
 */
export function LargeTitleScreen({
  title,
  right,
  header,
  children,
  refreshing = false,
  onRefresh,
  onScrollDirection,
}: LargeTitleScreenProps) {
  const { colors, spacing, motion } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomSpace = useTabBarSpace();
  const y = useSharedValue(0);
  const normal = motion.duration.normal;
  const scrolled = useDerivedValue(() =>
    withTiming(y.get() > THRESHOLD ? 1 : 0, { duration: normal }),
  );

  const dragStart = useRef(0);
  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      y.set(e.contentOffset.y);
    },
  });

  const barStyle = useAnimatedStyle(() => ({
    borderBottomColor: interpolateColor(scrolled.get(), [0, 1], ['transparent', colors.border]),
  }));
  const smallTitle = useAnimatedStyle(() => ({
    opacity: scrolled.get(),
    transform: [{ translateY: interpolate(scrolled.get(), [0, 1], [8, 0]) }],
  }));
  const bigTitle = useAnimatedStyle(() => ({
    opacity: 1 - scrolled.get(),
    transform: [
      { translateY: interpolate(scrolled.get(), [0, 1], [0, -12]) },
      { scale: interpolate(scrolled.get(), [0, 1], [1, 0.75]) },
    ],
  }));

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <Animated.View
        style={[
          styles.bar,
          {
            paddingTop: insets.top,
            paddingHorizontal: spacing.lg,
            backgroundColor: colors.background,
          },
          barStyle,
        ]}
      >
        <View style={styles.barInner}>
          <Animated.View
            style={[styles.flex, smallTitle]}
            importantForAccessibility="no-hide-descendants"
          >
            <AppText variant="heading" numberOfLines={1}>
              {title}
            </AppText>
          </Animated.View>
          <View style={[styles.right, { gap: spacing.sm }]}>{right}</View>
        </View>
      </Animated.View>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        onScrollBeginDrag={(e) => {
          dragStart.current = e.nativeEvent.contentOffset.y;
        }}
        onScrollEndDrag={(e) => {
          const endY = e.nativeEvent.contentOffset.y;
          onScrollDirection?.(endY <= 0 || endY < dragStart.current);
        }}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          ) : undefined
        }
        contentContainerStyle={{ paddingBottom: bottomSpace }}
      >
        <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.lg }}>
          <Animated.View style={[styles.origin, bigTitle]}>
            <AppText variant="title" accessibilityRole="header">
              {title}
            </AppText>
          </Animated.View>
        </View>
        {header}
        <View style={{ paddingHorizontal: spacing.lg, gap: spacing.xl }}>{children}</View>
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bar: { borderBottomWidth: 1, zIndex: 1 },
  barInner: { height: 56, flexDirection: 'row', alignItems: 'center' },
  right: { flexDirection: 'row', alignItems: 'center' },
  origin: { transformOrigin: 'left center' },
});
