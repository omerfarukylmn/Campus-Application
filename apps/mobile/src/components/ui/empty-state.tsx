import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme';
import { AppText } from './app-text';
import { Button } from './button';

export interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

/** Liste boşken veya ekran henüz hazır değilken gösterilir. */
export function EmptyState({ title, description, actionLabel, onAction }: EmptyStateProps) {
  const { spacing } = useTheme();
  return (
    <View style={[styles.root, { gap: spacing.sm, padding: spacing.xl }]}>
      <AppText variant="heading" style={styles.center}>
        {title}
      </AppText>
      {description ? (
        <AppText muted style={styles.center}>
          {description}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant="secondary" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center', flexGrow: 1 },
  center: { textAlign: 'center' },
});
