import type { LucideIcon } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/theme';
import { enter } from './animations';
import { AppText } from './app-text';
import { PressableScale } from './pressable-scale';

export interface IconButtonProps {
  icon: LucideIcon;
  /** Ekran okuyucu için zorunlu açıklama, ör. "Bildirimler" */
  label: string;
  onPress?: () => void;
  /** Okunmamış sayısı; değişince rozet büyüyüp oturur ve ikon bir kez sallanır */
  count?: number;
  /** Sayı yerine küçük kırmızı nokta */
  dot?: boolean;
  /** plain: zeminsiz · muted: surfaceMuted daire · surface: yüzen beyaz daire */
  tone?: 'plain' | 'muted' | 'surface';
  /** İkon rengi; varsayılan text */
  color?: string;
}

/** 44 px yuvarlak simge butonu */
export function IconButton({
  icon: Icon,
  label,
  onPress,
  count,
  dot,
  tone = 'muted',
  color,
}: IconButtonProps) {
  const { t } = useTranslation();
  const { colors, shadow } = useTheme();
  const rotate = useSharedValue(0);
  const prev = useRef(count);
  const [bump, setBump] = useState(0);

  useEffect(() => {
    if (Object.is(prev.current, count)) return;
    prev.current = count;
    setBump((n) => n + 1);
    const ease = { duration: 80, easing: Easing.bezier(0.2, 0, 0, 1) };
    rotate.set(
      withSequence(
        withTiming(16, ease),
        withTiming(-14, ease),
        withTiming(9, ease),
        withTiming(-5, ease),
        withTiming(0, ease),
      ),
    );
  }, [count, rotate]);

  const ringStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotate.get()}deg` }] }));

  const bg =
    tone === 'muted' ? colors.surfaceMuted : tone === 'surface' ? colors.surface : 'transparent';
  const a11y = count ? t('common.unreadCount', { label, count }) : label;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={a11y}
      onPress={onPress}
      style={[
        styles.root,
        { backgroundColor: bg },
        tone === 'surface' && shadow.float ? { boxShadow: shadow.float } : null,
      ]}
    >
      <Animated.View style={[styles.bell, ringStyle]}>
        <Icon size={24} color={color ?? colors.text} />
      </Animated.View>
      {dot && !count ? <View style={[styles.dot, { backgroundColor: colors.danger }]} /> : null}
      {count ? (
        <Animated.View
          key={bump}
          entering={bump > 0 ? enter.grow : undefined}
          style={[styles.badge, { backgroundColor: colors.danger, borderColor: colors.background }]}
        >
          <AppText variant="tab" style={[styles.badgeText, { color: colors.surface }]}>
            {count > 9 ? '9+' : String(count)}
          </AppText>
        </Animated.View>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bell: { transformOrigin: '50% 10%' },
  dot: { position: 'absolute', top: 10, right: 10, width: 8, height: 8, borderRadius: 4 },
  badge: {
    position: 'absolute',
    top: 0,
    right: 0,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontVariant: ['tabular-nums'] },
});
