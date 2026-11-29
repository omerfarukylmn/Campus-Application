import { AUTH_RULES } from '@kampus/shared';
import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { AppText, enter } from '@/components/ui';
import { useTheme } from '@/theme';

export interface CodeInputProps {
  value: string;
  onChange: (code: string) => void;
  /** 6 hane girilince çağrılır (kodu kendiliğinden gönderir) */
  onComplete?: (code: string) => void;
  error?: boolean;
  /** Aynı hata tekrar gelirse sallanma yeniden oynasın diye artırın */
  shakeKey?: number;
  disabled?: boolean;
  accessibilityLabel: string;
}

/**
 * 6 kutulu kod girişi. Görünmez tek bir TextInput klavyeyi ve SMS/e-posta otomatik doldurmayı yönetir;
 * kutular yalnızca gösterim. Girilen rakam hafifçe büyüyerek belirir, hatada kutular sallanır.
 */
export function CodeInput({
  value,
  onChange,
  onComplete,
  error = false,
  shakeKey,
  disabled = false,
  accessibilityLabel,
}: CodeInputProps) {
  const { colors, radius, spacing } = useTheme();
  const input = useRef<TextInput>(null);
  const shake = useSharedValue(0);
  const digits = Array.from({ length: AUTH_RULES.CODE_LENGTH }, (_, i) => value[i] ?? '');
  const active = Math.min(value.length, AUTH_RULES.CODE_LENGTH - 1);

  useEffect(() => {
    if (!error) return;
    const d = { duration: 60 };
    shake.set(
      withSequence(
        withTiming(-6, d),
        withTiming(6, d),
        withTiming(-4, d),
        withTiming(3, d),
        withTiming(0, d),
      ),
    );
  }, [error, shakeKey, shake]);

  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.get() }] }));

  return (
    <Pressable accessible={false} onPress={() => input.current?.focus()} disabled={disabled}>
      <Animated.View style={[styles.row, { gap: spacing.sm }, shakeStyle]}>
        {digits.map((digit, i) => {
          const focused = !disabled && !error && i === active && !digit;
          return (
            <View
              key={i}
              style={[
                styles.box,
                {
                  borderRadius: radius.md,
                  backgroundColor: colors.surfaceMuted,
                  borderColor: error ? colors.danger : focused ? colors.primary : 'transparent',
                },
              ]}
            >
              {digit ? (
                <Animated.View key={`${i}${digit}`} entering={enter.grow}>
                  <AppText variant="title">{digit}</AppText>
                </Animated.View>
              ) : focused ? (
                <View style={[styles.caret, { backgroundColor: colors.primary }]} />
              ) : null}
            </View>
          );
        })}
      </Animated.View>
      <TextInput
        ref={input}
        value={value}
        onChangeText={(text) => {
          const code = text.replace(/\D/g, '').slice(0, AUTH_RULES.CODE_LENGTH);
          onChange(code);
          if (code.length === AUTH_RULES.CODE_LENGTH && code !== value) onComplete?.(code);
        }}
        editable={!disabled}
        autoFocus
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={AUTH_RULES.CODE_LENGTH}
        caretHidden
        accessibilityLabel={accessibilityLabel}
        style={styles.hidden}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  box: { flex: 1, height: 56, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  caret: { width: 2, height: 24 },
  // Ekranda görünmez ama odaklanabilir kalır (opacity 0 olan girişler bazı Android sürümlerinde klavye açmaz)
  hidden: { position: 'absolute', width: 1, height: 1, opacity: 0.01 },
});
