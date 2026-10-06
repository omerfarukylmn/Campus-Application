import { Stack } from 'expo-router';
import { useTheme } from '@/theme';

/** Giriş akışı (oturum yokken açık) — Sahibi: Üye 2. Ekranlar kendi üst barını çizer. */
export const unstable_settings = { initialRouteName: 'login' };

export default function AuthLayout() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    />
  );
}
