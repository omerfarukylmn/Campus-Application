import type { LucideIcon } from 'lucide-react-native';
import { Children, Fragment, isValidElement, type ReactNode, useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useTheme } from '@/theme';
import { AppText } from './app-text';
import { type Tone, toneColors } from './badge';

export interface DialogProps {
  visible: boolean;
  /** Karartmaya dokununca veya geri tuşunda çağrılır; visible'ı false yapın */
  onClose: () => void;
  title: string;
  description?: string;
  icon?: LucideIcon;
  /** Simge dairesinin tonu; silme onayında danger */
  tone?: Tone;
  /** Ek içerik (ör. "Anladım" onay kutusu) */
  children?: ReactNode;
  /** Butonlar (fullWidth verin); eşit genişlikte yan yana dizilir */
  actions: ReactNode;
}

/**
 * Onay penceresi: ortada açılan kart (köşe 28), %40 karartma. Büyüyerek açılır, solarak kapanır.
 * Geri alınamayan işlemlerden (hesap silme, ilanı kaldırma) önce kullanın.
 */
export function Dialog({
  visible,
  onClose,
  title,
  description,
  icon: Icon,
  tone = 'primary',
  children,
  actions,
}: DialogProps) {
  const { colors, spacing, radius, shadow, motion } = useTheme();
  const [closing, setClosing] = useState(false);
  const [prevVisible, setPrevVisible] = useState(visible);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    setClosing(!visible);
  }
  const progress = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      progress.set(withSpring(1, motion.spring));
      return;
    }
    if (!closing) return;
    progress.set(
      withTiming(0, { duration: motion.duration.fast }, (done) => {
        if (done) scheduleOnRN(setClosing, false);
      }),
    );
  }, [visible, closing, progress, motion.spring, motion.duration.fast]);

  const scrimStyle = useAnimatedStyle(() => ({ opacity: Math.min(progress.get(), 1) * 0.4 }));
  const cardStyle = useAnimatedStyle(() => ({
    opacity: Math.min(progress.get(), 1),
    transform: [{ scale: 0.9 + 0.1 * progress.get() }],
  }));

  if (!visible && !closing) return null;
  const c = toneColors(colors, tone);

  return (
    <Modal transparent visible statusBarTranslucent animationType="none" onRequestClose={onClose}>
      <View style={[styles.center, { paddingHorizontal: spacing.xl }]}>
        <Animated.View
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, scrimStyle]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderRadius: radius.xl,
              padding: spacing.xl,
              boxShadow: shadow.float,
            },
            cardStyle,
          ]}
        >
          {Icon ? (
            <View style={[styles.icon, { backgroundColor: c.bg }]}>
              <Icon size={24} color={c.fg} />
            </View>
          ) : null}
          <AppText
            variant="heading"
            accessibilityRole="header"
            style={{ marginTop: Icon ? spacing.lg : 0 }}
          >
            {title}
          </AppText>
          {description ? (
            <AppText muted style={{ marginTop: spacing.xs }}>
              {description}
            </AppText>
          ) : null}
          {children ? <View style={{ marginTop: spacing.lg }}>{children}</View> : null}
          <View style={[styles.actions, { gap: spacing.sm, marginTop: spacing.lg }]}>
            {Children.map(flatten(actions), (action) => (
              <View style={styles.action}>{action}</View>
            ))}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

/** <>…</> ile verilen butonları tek tek ele almak için parçayı açar */
function flatten(node: ReactNode): ReactNode {
  return isValidElement<{ children?: ReactNode }>(node) && node.type === Fragment
    ? node.props.children
    : node;
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center' },
  card: { alignSelf: 'stretch' },
  icon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row' },
  action: { flex: 1 },
});
