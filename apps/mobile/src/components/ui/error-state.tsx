import { CloudOff, RefreshCw } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/theme';
import { AppText } from './app-text';
import { PressableScale } from './pressable-scale';
import { StateIcon } from './empty-state';

export interface ErrorStateProps {
  /** API'den gelen Türkçe mesaj; yoksa genel mesaj gösterilir */
  message?: string;
  title?: string;
  onRetry?: () => void;
}

/**
 * Veri yüklenemediğinde: ikon büyüyerek belirir; "Tekrar dene"ye basınca yenile ikonu bir tur döner.
 * useQuery'nin error ve refetch değerleriyle kullanın.
 */
export function ErrorState({ message, title, onRetry }: ErrorStateProps) {
  const { t } = useTranslation();
  const { colors, spacing, controlHeight, motion } = useTheme();
  const turn = useSharedValue(0);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));

  const retry = () => {
    turn.set(
      withSequence(
        withTiming(360, { duration: motion.duration.slow, easing: motion.easing.standard }),
        withTiming(0, { duration: 0 }),
      ),
    );
    if (onRetry) setTimeout(onRetry, motion.duration.slow);
  };

  return (
    <View
      accessibilityRole="alert"
      style={[styles.root, { paddingHorizontal: spacing.xl, paddingVertical: spacing.xxl }]}
    >
      <StateIcon icon={CloudOff} />
      <AppText variant="heading" style={[styles.center, { marginTop: spacing.lg }]}>
        {title ?? t('common.errorTitle')}
      </AppText>
      <AppText muted style={[styles.center, styles.text, { marginTop: spacing.xs }]}>
        {message ?? t('common.errorGeneric')}
      </AppText>
      {onRetry ? (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t('common.retry')}
          onPress={retry}
          stateLayerColor={colors.primary}
          style={[
            styles.retry,
            {
              marginTop: spacing.xl - 4,
              minHeight: controlHeight,
              paddingHorizontal: spacing.xl,
              gap: spacing.sm,
              backgroundColor: colors.primaryContainer,
            },
          ]}
        >
          <Animated.View style={spin}>
            <RefreshCw size={20} color={colors.onPrimaryContainer} />
          </Animated.View>
          <AppText variant="label" style={{ color: colors.onPrimaryContainer }}>
            {t('common.retry')}
          </AppText>
        </PressableScale>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center', flexGrow: 1 },
  center: { textAlign: 'center' },
  text: { maxWidth: 280 },
  retry: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
  },
});
