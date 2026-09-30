import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const tabIcon =
  (name: IconName) =>
  ({ color, size }: { color: ColorValue; size: number }) => (
    <Ionicons name={name} color={color} size={size} />
  );

/**
 * Alt menü (5 sekme) — Sahibi: Üye 4
 * Sekme ekranlarının içeriği sahiplerine aittir: index (Üye 1), map (Üye 4), events (Üye 3),
 * listings (Üye 7), profile (Üye 2). Sekme eklemek veya sırasını değiştirmek için Üye 4'e talep açın.
 */
export default function TabsLayout() {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.background, borderTopColor: colors.border },
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: { color: colors.text },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: t('common.tabs.home'), tabBarIcon: tabIcon('home-outline') }}
      />
      <Tabs.Screen
        name="map"
        options={{ title: t('common.tabs.map'), tabBarIcon: tabIcon('map-outline') }}
      />
      <Tabs.Screen
        name="events"
        options={{ title: t('common.tabs.events'), tabBarIcon: tabIcon('calendar-outline') }}
      />
      <Tabs.Screen
        name="listings"
        options={{ title: t('common.tabs.listings'), tabBarIcon: tabIcon('pricetags-outline') }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: t('common.tabs.profile'), tabBarIcon: tabIcon('person-circle-outline') }}
      />
    </Tabs>
  );
}
