import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';
import { TopBar } from './top-bar';

export interface FormScreenProps {
  /** Verilirse geri butonlu üst bar gösterilir */
  title?: string;
  /** Üst barın sağ öğesi */
  right?: ReactNode;
  children: ReactNode;
  /** Klavyenin ve güvenli alanın üstünde sabit duran ana eylem (ör. "Kaydet" butonu) */
  footer?: ReactNode;
}

/**
 * Form ve akış ekranları (giriş, kayıt, ilan ver, etkinlik formu): üst bar + kayan içerik + altta sabit eylem.
 * Klavye açılınca alt eylem klavyenin üstüne çıkar. Stack başlığını kapatın: headerShown: false
 */
export function FormScreen({ title, right, children, footer }: FormScreenProps) {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {title ? <TopBar title={title} right={right} /> : <View style={{ height: insets.top }} />}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.root}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            {
              paddingHorizontal: spacing.lg,
              paddingBottom: footer ? spacing.lg : Math.max(insets.bottom, spacing.lg),
              gap: spacing.lg,
            },
          ]}
        >
          {children}
        </ScrollView>
        {footer ? (
          <View
            style={{
              paddingHorizontal: spacing.lg,
              paddingTop: spacing.md,
              paddingBottom: Math.max(insets.bottom, spacing.lg),
              gap: spacing.sm,
              backgroundColor: colors.background,
            }}
          >
            {footer}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flexGrow: 1 },
});
