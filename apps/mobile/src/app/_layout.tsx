import '@/i18n';
import {
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Appearance, Platform, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SnackbarProvider } from '@/components/ui';
import { queryClient } from '@/core/api/query-client';
import { useAuthStore } from '@/core/auth/auth-store';
import { useStoresHydrated } from '@/core/hydration';
import { usePreferences } from '@/core/preferences';
import { usePushNotifications } from '@/features/notifications/push';
import { useTheme } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

/**
 * Kök yerleşim — Sahibi: Üye 4
 * Sağlayıcılar (hareket/jest, güvenli alan, TanStack Query, kısa bildirim, çeviri), Inter yazı tipi,
 * telefon bildirimleri (usePushNotifications) ve oturuma göre hangi ekranların açık olduğu
 * (Stack.Protected) burada kurulur:
 *   ilk açılış → tanıtım · giriş yok → (auth) · giriş var veya misafir → uygulama
 * Yeni ekranlar src/app altına dosya olarak eklendiğinde otomatik tanınır; bu dosyayı değiştirmeniz gerekmez.
 */
export default function RootLayout() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_600SemiBold, Inter_700Bold });
  const hydrated = useStoresHydrated();
  const ready = (fontsLoaded || !!fontError) && hydrated;

  const signedIn = useAuthStore((state) => state.user !== null);
  const { seenOnboarding, guest, theme } = usePreferences();
  usePushNotifications(signedIn);

  useEffect(() => {
    // Ayarlar → Tema: telefonun açık/koyu ayarını uygulama içinde geçersiz kılar (web'de yok)
    if (Platform.OS !== 'web')
      Appearance.setColorScheme(theme === 'system' ? 'unspecified' : theme);
  }, [theme]);

  useEffect(() => {
    // Ekran geçişlerinde ve klavye açılırken arkada beyaz bir an görünmesin (koyu tema)
    SystemUI.setBackgroundColorAsync(colors.background).catch(() => undefined);
  }, [colors.background]);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <SnackbarProvider>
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
              <Stack.Protected guard={!seenOnboarding}>
                <Stack.Screen name="onboarding" options={noHeader} />
              </Stack.Protected>
              <Stack.Protected guard={seenOnboarding && !signedIn}>
                <Stack.Screen name="(auth)" options={noHeader} />
              </Stack.Protected>
              <Stack.Protected guard={seenOnboarding && (signedIn || guest)}>
                <Stack.Screen name="(tabs)" options={noHeader} />
                <Stack.Screen name="profile/settings" options={noHeader} />
                <Stack.Screen name="search" options={noHeader} />
                <Stack.Screen name="announcements/index" options={noHeader} />
                <Stack.Screen name="announcements/[id]" options={noHeader} />
                <Stack.Screen name="announcements/web/[id]" options={noHeader} />
                <Stack.Screen name="events/[id]" options={noHeader} />
                <Stack.Screen name="communities/index" options={noHeader} />
                <Stack.Screen name="communities/[id]" options={noHeader} />
                <Stack.Screen name="comments/[targetType]/[targetId]" options={noHeader} />
                <Stack.Screen name="menu/index" options={noHeader} />
                <Stack.Screen name="menu/dishes/[id]" options={noHeader} />
                <Stack.Screen name="campaigns/index" options={noHeader} />
                <Stack.Screen name="campaigns/[id]" options={noHeader} />
                <Stack.Screen name="businesses/[id]" options={noHeader} />
                <Stack.Screen name="places/[id]" options={noHeader} />
                <Stack.Screen name="tours/index" options={noHeader} />
                <Stack.Screen name="tours/[id]" options={noHeader} />
                <Stack.Screen name="dorms/index" options={noHeader} />
                <Stack.Screen name="dorms/[id]" options={noHeader} />
                <Stack.Screen name="listings/[id]" options={noHeader} />
                <Stack.Screen name="calendar/index" options={noHeader} />
              </Stack.Protected>
              <Stack.Protected guard={signedIn}>
                <Stack.Screen name="profile/edit" options={noHeader} />
                <Stack.Screen name="profile/change-password" options={noHeader} />
                <Stack.Screen name="notifications" options={noHeader} />
                <Stack.Screen name="events/new" options={noHeader} />
                <Stack.Screen name="events/edit/[id]" options={noHeader} />
                <Stack.Screen name="events/attendees/[id]" options={noHeader} />
                <Stack.Screen name="communities/edit/[id]" options={noHeader} />
                <Stack.Screen name="communities/manage/[id]" options={noHeader} />
                <Stack.Screen name="comments/mine" options={noHeader} />
                <Stack.Screen name="campaigns/new" options={noHeader} />
                <Stack.Screen name="campaigns/edit/[id]" options={noHeader} />
                <Stack.Screen name="businesses/manage/[id]" options={noHeader} />
                <Stack.Screen name="businesses/edit/[id]" options={noHeader} />
                <Stack.Screen name="dorms/edit/[id]" options={noHeader} />
                <Stack.Screen name="listings/new" options={noHeader} />
                <Stack.Screen name="listings/edit/[id]" options={noHeader} />
                <Stack.Screen name="listings/mine" options={noHeader} />
                <Stack.Screen name="announcements/mine" options={noHeader} />
                <Stack.Screen name="announcements/write/[id]" options={noHeader} />
                <Stack.Screen name="users/[id]" options={noHeader} />
                {/* Yönetim (moderatör ve yönetici; yetki API'de denetlenir) */}
                <Stack.Screen name="admin/approvals" options={noHeader} />
                <Stack.Screen name="admin/reports" options={noHeader} />
                <Stack.Screen name="admin/announcements/index" options={noHeader} />
                <Stack.Screen name="admin/announcements/[id]" options={noHeader} />
                <Stack.Screen name="admin/users/index" options={noHeader} />
                <Stack.Screen name="admin/users/[id]" options={noHeader} />
                <Stack.Screen name="admin/academic-calendar" options={noHeader} />
              </Stack.Protected>
            </Stack>
          </SnackbarProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** Bu ekranlar kendi üst barını (TopBar) çizer */
const noHeader = { headerShown: false } as const;

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
