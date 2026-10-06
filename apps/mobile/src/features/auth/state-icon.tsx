import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';
import { enter, type Tone, toneColors } from '@/components/ui';
import { useTheme } from '@/theme';

/** Form ekranlarının başındaki 56 px ikon dairesi (zarf, anahtar, onay) */
export function FormIcon({ icon: Icon, tone = 'primary' }: { icon: LucideIcon; tone?: Tone }) {
  const { colors } = useTheme();
  const c = toneColors(colors, tone);
  return (
    <Animated.View entering={enter.grow} style={[styles.circle, { backgroundColor: c.bg }]}>
      <Icon size={26} color={c.fg} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  circle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
