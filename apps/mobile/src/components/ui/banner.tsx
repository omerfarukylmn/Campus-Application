import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useTheme } from '@/theme';
import { enter } from './animations';
import { AppText } from './app-text';
import { type Tone, toneColors } from './badge';

export interface BannerProps {
  message: string;
  /** danger: form hatası · warning: uyarı · success: bilgi onayı · primary: genel bilgi */
  tone?: Tone;
  icon?: LucideIcon;
}

/**
 * Formun üstündeki açıklama kutusu (ör. "E-posta veya şifre hatalı"). Yukarıdan kayarak gelir.
 * Mesaj değişince yeniden oynar; ekran okuyucu hemen okur.
 */
export function Banner({ message, tone = 'danger', icon: Icon }: BannerProps) {
  const { colors, spacing, radius } = useTheme();
  const c = toneColors(colors, tone);
  return (
    <Animated.View key={message} entering={enter.drop()}>
      <View
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[
          styles.root,
          {
            backgroundColor: c.bg,
            borderRadius: radius.md,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
            gap: spacing.sm,
          },
        ]}
      >
        {Icon ? <Icon size={18} color={c.fg} /> : null}
        <AppText variant="caption" style={[styles.text, { color: c.fg }]}>
          {message}
        </AppText>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flexDirection: 'row', alignItems: 'flex-start' },
  text: { flex: 1 },
});
