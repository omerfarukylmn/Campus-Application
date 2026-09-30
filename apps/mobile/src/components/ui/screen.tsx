import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';

export interface ScreenProps {
  children: ReactNode;
  /** İçerik kaydırılabilir olsun mu? Liste ekranlarında FlatList kullanıyorsanız false bırakın. */
  scroll?: boolean;
  /** Çekip yenileme: scroll=true iken verilir */
  refreshing?: boolean;
  onRefresh?: () => void;
}

/** Her ekranın dış kabı: güvenli alan, arka plan rengi ve kenar boşlukları. */
export function Screen({ children, scroll = false, refreshing = false, onRefresh }: ScreenProps) {
  const { colors, spacing } = useTheme();
  const padding = { padding: spacing.lg, gap: spacing.lg };

  return (
    <SafeAreaView
      edges={['left', 'right']}
      style={[styles.root, { backgroundColor: colors.background }]}
    >
      {scroll ? (
        <ScrollView
          contentContainerStyle={padding}
          refreshControl={
            onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} /> : undefined
          }
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.root, padding]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
