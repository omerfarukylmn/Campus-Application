import * as Location from 'expo-location';
import { Bell, CalendarDays, type LucideIcon, MapPin, Navigation, Tag } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  interpolate,
  interpolateColor,
  type SharedValue,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { AppText, Appear, Button, ListGroup, ListRow } from '@/components/ui';
import { usePreferences } from '@/core/preferences';
import { getNotifications } from '@/features/notifications/native';
import { useTheme } from '@/theme';

const SLIDES: { key: 'events' | 'map' | 'listings'; icon: LucideIcon }[] = [
  { key: 'events', icon: CalendarDays },
  { key: 'map', icon: MapPin },
  { key: 'listings', icon: Tag },
];

/**
 * Tanıtım (ilk açılışta bir kez) — Sahibi: Üye 2
 * Kaydırarak veya Devam ile ilerler; çizim ve yazı farklı hızda kayar (paralaks), noktalar uzayıp kısalır.
 * Son sayfada bildirim ve konum izni istenir; "Şimdi değil" izin istemeden geçer.
 */
export default function OnboardingScreen() {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const completeOnboarding = usePreferences((s) => s.completeOnboarding);
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const x = useSharedValue(0);
  const [index, setIndex] = useState(0);
  const [asking, setAsking] = useState(false);
  const last = index === SLIDES.length - 1;

  const onScroll = useAnimatedScrollHandler((e) => {
    x.set(e.contentOffset.x);
  });
  const goTo = (page: number) => {
    scrollRef.current?.scrollTo({ x: page * width, animated: true });
    setIndex(page);
  };

  const allowAndStart = async () => {
    setAsking(true);
    try {
      await getNotifications()?.requestPermissionsAsync();
      await Location.requestForegroundPermissionsAsync();
    } catch {
      // İzin penceresi açılamazsa da devam edilir; izinler sonra Ayarlar'dan verilebilir
    } finally {
      completeOnboarding();
    }
  };

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: colors.background,
          paddingTop: insets.top,
          paddingBottom: Math.max(insets.bottom, spacing.lg),
        },
      ]}
    >
      <View style={[styles.topBar, { paddingHorizontal: spacing.sm }]}>
        {!last ? (
          <Button
            variant="text"
            label={t('auth.onboarding.skip')}
            onPress={() => goTo(SLIDES.length - 1)}
          />
        ) : null}
      </View>

      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        style={styles.pager}
      >
        {SLIDES.map((slide, i) => (
          <Slide
            key={slide.key}
            slide={slide.key}
            icon={slide.icon}
            index={i}
            x={x}
            width={width}
          />
        ))}
      </Animated.ScrollView>

      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.lg }}>
        <Dots x={x} width={width} onPress={goTo} />
        {last ? (
          <Appear index={0}>
            <View style={{ gap: spacing.lg }}>
              <ListGroup>
                <ListRow
                  icon={Bell}
                  title={t('auth.onboarding.notifications')}
                  subtitle={t('auth.onboarding.notificationsHint')}
                />
                <ListRow
                  icon={Navigation}
                  title={t('auth.onboarding.location')}
                  subtitle={t('auth.onboarding.locationHint')}
                />
              </ListGroup>
              <View style={{ gap: spacing.sm }}>
                <Button
                  fullWidth
                  label={t('auth.onboarding.allow')}
                  loading={asking}
                  onPress={allowAndStart}
                />
                <Button
                  fullWidth
                  variant="text"
                  label={t('auth.onboarding.notNow')}
                  onPress={completeOnboarding}
                />
              </View>
            </View>
          </Appear>
        ) : (
          <Button fullWidth label={t('auth.onboarding.next')} onPress={() => goTo(index + 1)} />
        )}
      </View>
    </View>
  );
}

function Slide({
  index,
  x,
  width,
  icon: Icon,
  slide: slideKey,
}: {
  index: number;
  x: SharedValue<number>;
  width: number;
  icon: LucideIcon;
  slide: (typeof SLIDES)[number]['key'];
}) {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const range = [(index - 1) * width, index * width, (index + 1) * width];
  const art = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(x.get(), range, [40, 0, -40]) }],
  }));
  const text = useAnimatedStyle(() => ({
    opacity: interpolate(x.get(), range, [0, 1, 0]),
    transform: [{ translateX: interpolate(x.get(), range, [96, 0, -96]) }],
  }));
  const artWidth = width - spacing.lg * 2;

  return (
    <View style={{ width, paddingHorizontal: spacing.lg }}>
      <Animated.View
        style={[styles.art, { borderRadius: radius.xl, backgroundColor: colors.surfaceMuted }, art]}
      >
        <Svg
          width={artWidth}
          height={300}
          viewBox={`0 0 ${artWidth} 300`}
          style={StyleSheet.absoluteFill}
        >
          {slideKey === 'map' ? (
            <>
              <Path
                d={`M0 150 H${artWidth} M${artWidth / 3} 0 V300 M${(artWidth * 2) / 3} 0 V300`}
                stroke={colors.surface}
                strokeWidth={14}
                fill="none"
              />
              <Path
                d={`M60 240 C 140 240, 140 120, ${(artWidth * 2) / 3} 110`}
                stroke={colors.primary}
                strokeWidth={3}
                strokeDasharray="7 7"
                fill="none"
              />
            </>
          ) : (
            [0, 1, 2, 3].map((k) => (
              <Circle
                key={k}
                cx={artWidth / 2}
                cy={150}
                r={50 + k * 38}
                stroke={colors.outline}
                strokeOpacity={0.5}
                fill="none"
              />
            ))
          )}
        </Svg>
        <View
          style={[
            styles.artIcon,
            { borderRadius: radius.xl, backgroundColor: colors.primaryContainer },
          ]}
        >
          <Icon size={44} strokeWidth={1.8} color={colors.onPrimaryContainer} />
        </View>
      </Animated.View>
      <Animated.View style={[{ marginTop: spacing.xxl + spacing.lg, gap: spacing.sm }, text]}>
        <AppText variant="title" accessibilityRole="header">
          {t(`auth.onboarding.slides.${slideKey}.title`)}
        </AppText>
        <AppText muted>{t(`auth.onboarding.slides.${slideKey}.text`)}</AppText>
      </Animated.View>
    </View>
  );
}

function Dots({
  x,
  width,
  onPress,
}: {
  x: SharedValue<number>;
  width: number;
  onPress: (i: number) => void;
}) {
  const { t } = useTranslation();
  return (
    <View accessibilityRole="tablist" style={styles.dots}>
      {SLIDES.map((slide, i) => (
        <Dot
          key={slide.key}
          index={i}
          x={x}
          width={width}
          label={t('auth.onboarding.slide', { n: i + 1 })}
          onPress={() => onPress(i)}
        />
      ))}
    </View>
  );
}

function Dot({
  index,
  x,
  width,
  label,
  onPress,
}: {
  index: number;
  x: SharedValue<number>;
  width: number;
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const style = useAnimatedStyle(() => {
    const distance = Math.min(Math.abs(x.get() / width - index), 1);
    return {
      width: interpolate(distance, [0, 1], [24, 6]),
      backgroundColor: interpolateColor(distance, [0, 1], [colors.primary, colors.outline]),
    };
  });
  return (
    <Pressable accessibilityRole="tab" accessibilityLabel={label} onPress={onPress} hitSlop={12}>
      <Animated.View style={[styles.dot, style]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: { height: 56, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' },
  pager: { flex: 1 },
  art: { height: 300, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  artIcon: { width: 96, height: 96, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', gap: 6, height: 6, alignItems: 'center' },
  dot: { height: 6, borderRadius: 3 },
});
