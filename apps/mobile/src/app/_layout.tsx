import '@/i18n';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { queryClient } from '@/core/api/query-client';
import { useTheme } from '@/theme';

/**
 * Kök yerleşim — Sahibi: Üye 4
 * Sağlayıcılar (TanStack Query, güvenli alan, çeviri) burada kurulur. Yeni ekranlar src/app altına
 * dosya olarak eklendiğinde otomatik tanınır; bu dosyayı değiştirmeniz gerekmez.
 */
export default function RootLayout() {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="auto" />
        <Stack
          screenOptions={{
            headerBackTitle: t('common.back'),
            headerTintColor: colors.primary,
            headerStyle: { backgroundColor: colors.background },
            headerTitleStyle: { color: colors.text },
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </Stack>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
