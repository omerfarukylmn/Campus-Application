import { formatRelativeTr } from '@kampus/shared';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { AppText, Skeleton, toneColors } from '@/components/ui';
import { fontFamily, useTheme } from '@/theme';
import type { AppNotification } from './api';
import { NOTIFICATION_STYLE } from './type-style';

/**
 * Bildirim satırı. Okunmamışsa zemin renkli ve sağda nokta var; okununca zemin ve nokta söner.
 * "Tümünü okundu işaretle"de noktalar sırayla (fadeDelay) söner.
 */
export function NotificationRow({
  notification: n,
  fadeDelay = 0,
  onPress,
}: {
  notification: AppNotification;
  fadeDelay?: number;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { colors, spacing, motion } = useTheme();
  const unread = n.readAt === null;
  const progress = useSharedValue(unread ? 1 : 0);
  const style = NOTIFICATION_STYLE[n.type];
  const tone = toneColors(colors, style.tone);
  const Icon = style.icon;

  useEffect(() => {
    progress.set(
      withDelay(
        unread ? 0 : fadeDelay,
        withTiming(unread ? 1 : 0, {
          duration: motion.duration.normal,
          easing: motion.easing.standard,
        }),
      ),
    );
  }, [unread, fadeDelay, progress, motion]);

  const background = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.get(),
      [0, 1],
      [colors.background, colors.primaryContainer],
    ),
  }));
  const dot = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ scale: interpolate(progress.get(), [0, 1], [0.5, 1]) }],
  }));
  const time = formatRelativeTr(n.createdAt, { short: true });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[unread ? t('notifications.unreadDot') : '', n.title, n.body, time]
        .filter(Boolean)
        .join(', ')}
      onPress={onPress}
    >
      <Animated.View
        style={[
          styles.row,
          { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.md },
          background,
        ]}
      >
        <View style={[styles.icon, { backgroundColor: tone.bg }]}>
          <Icon size={18} color={tone.fg} />
        </View>
        <View style={styles.text}>
          <View style={[styles.titleRow, { gap: spacing.sm }]}>
            <AppText
              numberOfLines={2}
              style={[styles.flex, unread ? { fontFamily: fontFamily.semibold } : null]}
            >
              {n.title}
            </AppText>
            <AppText variant="caption" muted>
              {time}
            </AppText>
          </View>
          <AppText variant="caption" muted numberOfLines={2} style={{ marginTop: 2 }}>
            {n.body}
          </AppText>
        </View>
        <View style={styles.dotSlot}>
          <Animated.View style={[styles.dot, { backgroundColor: colors.primary }, dot]} />
        </View>
      </Animated.View>
    </Pressable>
  );
}

export function NotificationRowSkeleton() {
  const { spacing } = useTheme();
  return (
    <View style={[styles.row, { padding: spacing.lg, gap: spacing.md }]}>
      <Skeleton width={40} height={40} radius={20} />
      <View style={[styles.text, { gap: spacing.sm }]}>
        <Skeleton width="75%" />
        <Skeleton height={12} />
        <Skeleton width="25%" height={12} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start' },
  flex: { flex: 1 },
  dotSlot: { width: 8, paddingTop: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
