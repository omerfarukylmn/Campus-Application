import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { TabBar } from '@/components/ui';
import { useTheme } from '@/theme';

/**
 * Alt menü (5 sekme) — Sahibi: Üye 4
 * Sıra: Anasayfa · Etkinlikler · Harita (ortada, yükseltilmiş) · İlanlar · Profil.
 * Görünüm ve hareketler components/ui/tab-bar.tsx'te (Üye 1). Menü ekranın üstünde yüzer:
 * sekme ekranları en alta useTabBarSpace() kadar boşluk bırakır (LargeTitleScreen bunu kendisi yapar).
 * Sekme ekranlarının içeriği sahiplerine aittir: index (Üye 1), events (Üye 3), map (Üye 4),
 * listings (Üye 7), profile (Üye 2). Sekme eklemek veya sırasını değiştirmek için Üye 4'e talep açın.
 */
export default function TabsLayout() {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('common.tabs.home') }} />
      <Tabs.Screen name="events" options={{ title: t('common.tabs.events') }} />
      <Tabs.Screen name="map" options={{ title: t('common.tabs.map') }} />
      <Tabs.Screen name="listings" options={{ title: t('common.tabs.listings') }} />
      <Tabs.Screen name="profile" options={{ title: t('common.tabs.profile') }} />
    </Tabs>
  );
}
