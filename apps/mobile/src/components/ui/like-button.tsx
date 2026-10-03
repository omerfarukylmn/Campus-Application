import { Heart } from 'lucide-react-native';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/theme';
import { PressableScale } from './pressable-scale';

export interface LikeButtonProps {
  liked: boolean;
  onToggle: (next: boolean) => void;
  /** Ekran okuyucu açıklaması, ör. "Kaydet" */
  label: string;
  tone?: 'muted' | 'surface';
}

/** Kaydet/beğen: dokununca kalp 1,3'e büyüyüp yayla oturur, içi primary ile dolar */
export function LikeButton({ liked, onToggle, label, tone = 'muted' }: LikeButtonProps) {
  const { colors, motion, shadow } = useTheme();
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  const press = () => {
    const next = !liked;
    if (next) {
      scale.set(
        withSequence(
          withTiming(1.3, { duration: motion.duration.fast }),
          withSpring(1, motion.spring),
        ),
      );
    }
    onToggle(next);
  };

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: liked }}
      onPress={press}
      style={[
        styles.root,
        { backgroundColor: tone === 'surface' ? colors.surface : colors.surfaceMuted },
        tone === 'surface' && shadow.float ? { boxShadow: shadow.float } : null,
      ]}
    >
      <Animated.View style={style}>
        <Heart
          size={24}
          color={liked ? colors.primary : colors.text}
          fill={liked ? colors.primary : 'transparent'}
        />
      </Animated.View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
