import { passwordStrength } from '@kampus/shared';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { AppText } from '@/components/ui';
import { useTheme } from '@/theme';

/** Şifre gücü: 4 çubuk + yazı. Şifre boşken görünmez. */
export function PasswordStrength({ password }: { password: string }) {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  if (!password) return null;
  const score = passwordStrength(password);
  const color = score === 0 ? colors.danger : score === 1 ? colors.warning : colors.success;
  return (
    <Animated.View layout={LinearTransition} style={{ gap: spacing.xs }}>
      <View style={[styles.bars, { gap: 6 }]}>
        {[1, 2, 3, 4].map((bar) => (
          <View
            key={bar}
            style={[
              styles.bar,
              { backgroundColor: bar <= Math.max(score, 1) ? color : colors.border },
            ]}
          />
        ))}
      </View>
      <AppText variant="caption" style={{ color }}>
        {t(`auth.strength.${score}`)}
      </AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bars: { flexDirection: 'row' },
  bar: { flex: 1, height: 4, borderRadius: 2 },
});
