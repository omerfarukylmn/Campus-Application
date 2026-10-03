import type { LucideIcon } from 'lucide-react-native';
import { Inbox } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useTheme } from '@/theme';
import { enter } from './animations';
import { AppText } from './app-text';
import { Button } from './button';

/** Boş ve hata durumlarındaki 72 px ikon dairesi; büyüyerek belirir */
export function StateIcon({
  icon: Icon,
  tone = 'primary',
}: {
  icon: LucideIcon;
  tone?: 'primary' | 'success';
}) {
  const { colors } = useTheme();
  const bg = tone === 'success' ? colors.successContainer : colors.primaryContainer;
  const fg = tone === 'success' ? colors.onSuccessContainer : colors.onPrimaryContainer;
  return (
    <Animated.View entering={enter.grow} style={[styles.icon, { backgroundColor: bg }]}>
      <Icon size={32} color={fg} />
    </Animated.View>
  );
}

export interface EmptyStateProps {
  title: string;
  description?: string;
  /** Duruma uygun ikon; varsayılan boş kutu */
  icon?: LucideIcon;
  actionLabel?: string;
  onAction?: () => void;
}

/** Liste boşken veya ekran henüz hazır değilken: ikon dairesi, kısa başlık, tek cümle açıklama, tonal buton */
export function EmptyState({
  title,
  description,
  icon = Inbox,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const { spacing } = useTheme();
  return (
    <View style={[styles.root, { paddingHorizontal: spacing.xl, paddingVertical: spacing.xxl }]}>
      <StateIcon icon={icon} />
      <AppText variant="heading" style={[styles.center, { marginTop: spacing.lg }]}>
        {title}
      </AppText>
      {description ? (
        <AppText muted style={[styles.center, styles.text, { marginTop: spacing.xs }]}>
          {description}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <View style={{ marginTop: spacing.xl - 4 }}>
          <Button label={actionLabel} onPress={onAction} variant="tonal" />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center', flexGrow: 1 },
  icon: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  text: { maxWidth: 280 },
});
