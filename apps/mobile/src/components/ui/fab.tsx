import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { useTheme } from '@/theme';
import { enter, exit } from './animations';
import { AppText } from './app-text';
import { PressableScale } from './pressable-scale';

export interface FabProps {
  icon: LucideIcon;
  /** Yazı; extended=false iken gizlenir ama ekran okuyucu yine okur */
  label: string;
  onPress: () => void;
  /** Aşağı kaydırınca false yapın: buton yalnız ikona küçülür */
  extended?: boolean;
}

/** Yüzen eylem butonu (ör. "İlan ver"). Ekranın sağ altına position: absolute ile yerleştirin. */
export function Fab({ icon: Icon, label, onPress, extended = true }: FabProps) {
  const { colors, spacing, shadow, motion } = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      stateLayerColor={colors.primary}
      style={[
        styles.root,
        {
          backgroundColor: colors.primaryContainer,
          paddingHorizontal: extended ? spacing.lg + 4 : 0,
        },
        !extended && styles.round,
        shadow.float ? { boxShadow: shadow.float } : null,
      ]}
    >
      <Animated.View
        layout={LinearTransition.duration(motion.duration.normal)}
        style={[styles.row, { gap: spacing.sm }]}
      >
        <Icon size={24} color={colors.onPrimaryContainer} />
        {extended ? (
          <Animated.View entering={enter.fade()} exiting={exit.fade()}>
            <AppText variant="label" style={{ color: colors.onPrimaryContainer }}>
              {label}
            </AppText>
          </Animated.View>
        ) : null}
      </Animated.View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: {
    height: 56,
    minWidth: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  round: { width: 56 },
  row: { flexDirection: 'row', alignItems: 'center' },
});
