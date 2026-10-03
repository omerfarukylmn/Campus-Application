import { X } from 'lucide-react-native';
import { type ReactNode, useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { useTranslation } from 'react-i18next';
import Animated, {
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { useTheme } from '@/theme';
import { AppText } from './app-text';
import { IconButton } from './icon-button';

export interface SheetProps {
  visible: boolean;
  /** Karartmaya dokununca, aşağı çekince veya X'e basınca çağrılır; visible'ı false yapın */
  onClose: () => void;
  title?: string;
  children: ReactNode;
  /** Altta sabit duran eylem alanı (ör. Vazgeç / Gönder) */
  footer?: ReactNode;
}

/** Aşağı çekme eşiği (px) ve hızı (px/sn) */
const DRAG_CLOSE = 80;
const FLING_CLOSE = 800;

/**
 * Alt sayfa: alttan yayla açılır, karartma %0 → %32. Tutamaçtan veya başlıktan aşağı çekince kapanır.
 * Üst köşeler 28, yüzen gölge. İçerik uzunsa kendi içinde kayar (ekranın en fazla %88'i).
 */
export function Sheet({ visible, onClose, title, children, footer }: SheetProps) {
  const [closing, setClosing] = useState(false);
  const [prevVisible, setPrevVisible] = useState(visible);
  if (visible !== prevVisible) {
    // Önceki çizimden gelen bilgi: kapanırken kapanış hareketi bitene kadar ekranda kal
    setPrevVisible(visible);
    setClosing(!visible);
  }
  const mounted = visible || closing;
  const { height } = useWindowDimensions();
  const y = useSharedValue(height);
  const { motion } = useTheme();
  const { spring, duration, easing } = motion;

  useEffect(() => {
    if (visible) {
      y.set(height);
      y.set(withSpring(0, spring));
      return;
    }
    if (!closing) return;
    y.set(
      withTiming(height, { duration: duration.normal, easing: easing.exit }, (done) => {
        if (done) scheduleOnRN(setClosing, false);
      }),
    );
  }, [visible, closing, height, y, spring, duration.normal, easing.exit]);

  if (!mounted) return null;

  return (
    <Modal
      transparent
      visible
      statusBarTranslucent
      navigationBarTranslucent
      animationType="none"
      onRequestClose={onClose}
    >
      <GestureHandlerRootView style={styles.flex}>
        <SheetBody y={y} height={height} onClose={onClose} title={title} footer={footer}>
          {children}
        </SheetBody>
      </GestureHandlerRootView>
    </Modal>
  );
}

function SheetBody({
  y,
  height,
  onClose,
  title,
  footer,
  children,
}: Omit<SheetProps, 'visible'> & { y: SharedValue<number>; height: number }) {
  const { t } = useTranslation();
  const { colors, spacing, radius, shadow, motion } = useTheme();
  const insets = useSafeAreaInsets();

  const drag = Gesture.Pan()
    .onUpdate((e) => {
      y.set(Math.max(0, e.translationY));
    })
    .onEnd((e) => {
      if (e.translationY > DRAG_CLOSE || e.velocityY > FLING_CLOSE) {
        scheduleOnRN(onClose);
      } else {
        y.set(withSpring(0, motion.spring));
      }
    });

  const scrim = useAnimatedStyle(() => ({
    opacity: interpolate(y.get(), [0, height], [0.32, 0]),
  }));
  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.flex, styles.end]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, scrim]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
          style={styles.flex}
        />
      </Animated.View>
      <Animated.View
        accessibilityViewIsModal
        style={[
          styles.panel,
          {
            maxHeight: height * 0.88,
            backgroundColor: colors.surface,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
          },
          shadow.float ? { boxShadow: shadow.float } : null,
          panel,
        ]}
      >
        <GestureDetector gesture={drag}>
          <View accessibilityLabel={t('common.dragToClose')}>
            <View style={styles.handleWrap}>
              <View style={[styles.handle, { backgroundColor: colors.outline }]} />
            </View>
            {title !== undefined ? (
              <View style={[styles.header, { paddingLeft: spacing.xl, paddingRight: spacing.sm }]}>
                <AppText variant="heading" style={styles.flex} numberOfLines={1}>
                  {title}
                </AppText>
                <IconButton icon={X} label={t('common.close')} onPress={onClose} />
              </View>
            ) : null}
          </View>
        </GestureDetector>
        <ScrollView
          bounces={false}
          contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.lg }}
        >
          {children}
        </ScrollView>
        {footer ? (
          <View
            style={[
              styles.footer,
              {
                borderTopColor: colors.border,
                paddingHorizontal: spacing.xl,
                paddingTop: spacing.md,
                paddingBottom: Math.max(insets.bottom, spacing.lg),
              },
            ]}
          >
            {footer}
          </View>
        ) : (
          <View style={{ height: Math.max(insets.bottom, spacing.xl) }} />
        )}
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  end: { justifyContent: 'flex-end' },
  panel: { overflow: 'hidden' },
  handleWrap: { paddingTop: 12, paddingBottom: 8, alignItems: 'center' },
  handle: { width: 32, height: 4, borderRadius: 2 },
  header: { height: 56, marginTop: -4, flexDirection: 'row', alignItems: 'center' },
  footer: { borderTopWidth: 1 },
});
