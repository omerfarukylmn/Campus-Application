import { Bot } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { AppText, enter, toneColors } from '@/components/ui';
import { useTheme } from '@/theme';

/**
 * Küfür/hakaret denetiminin uyarısı — Sahibi: Üye 1
 * "Kampüs Asistanı"ndan gelen bir sohbet balonu gibi görünür; gönder düğmesinin hemen üstünde
 * durur. Mesaj sunucudan gelir ve sorunlu ifadeyi gösterir.
 */
export function ModerationNotice({ message }: { message: string }) {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const c = toneColors(colors, 'warning');
  return (
    <Animated.View key={message} entering={enter.drop()}>
      <View
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[styles.row, { gap: spacing.sm }]}
      >
        <View style={[styles.avatar, { backgroundColor: c.bg }]}>
          <Bot size={18} color={c.fg} />
        </View>
        <View style={[styles.column, { gap: spacing.xs }]}>
          <AppText variant="small" style={{ color: colors.textMuted }}>
            {t('common.moderation.assistant')}
          </AppText>
          <View
            style={{
              backgroundColor: c.bg,
              borderRadius: radius.lg,
              borderTopLeftRadius: radius.xs,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
            }}
          >
            <AppText variant="caption" style={{ color: c.fg }}>
              {message}
            </AppText>
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  column: { flex: 1 },
});
