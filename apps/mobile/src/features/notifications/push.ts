import Constants from 'expo-constants';
import type { NotificationResponse } from 'expo-notifications';
import { type Href, useRootNavigationState, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { api } from '@/core/api/client';
import { queryClient } from '@/core/api/query-client';
import { notificationsKeys } from './api';
import { getNotifications } from './native';

/**
 * Telefon bildirimleri (Expo push) — Sahibi: Üye 3
 * Giriş yapılınca, izin verilmişse telefon sunucuya kaydedilir; çıkışta kaydı silinir.
 * Push adresi almak için EAS proje kimliği gerekir (app.json → extra.eas.projectId, `eas init` ekler);
 * yoksa veya izin verilmemişse sessizce geçilir, bildirimler yine uygulamadaki kutuda görünür.
 * Expo Go (Android) push içermez; orada modül hiç yüklenmez (native.ts).
 */
const Notifications = getNotifications();

if (Notifications) {
  // Uygulama açıkken gelen bildirim de üstte görünsün
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

let registeredToken: string | null = null;

async function getPushToken(): Promise<string | null> {
  if (!Notifications) return null;
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') return null;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Kampüs Cepte',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const projectId: unknown =
    Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (typeof projectId !== 'string') return null;
  return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
}

/** İzin varsa telefonu push için kaydeder. Hata vermez. */
export async function registerPushDevice(): Promise<void> {
  try {
    const token = await getPushToken();
    if (!token) return;
    await api.post('/notifications/devices', { token, platform: Platform.OS });
    registeredToken = token;
  } catch {
    // Push isteğe bağlı: simülatör, Expo Go veya ağ sorunu uygulamayı durdurmaz
  }
}

/** Çıkışta çağrılır: bu telefona artık bu hesabın bildirimi gelmesin */
export async function unregisterPushDevice(): Promise<void> {
  const token = registeredToken;
  if (!token) return;
  registeredToken = null;
  await api.delete(`/notifications/devices/${encodeURIComponent(token)}`).catch(() => undefined);
}

function routeOf(response: NotificationResponse | null): Href | null {
  const route: unknown = response?.notification.request.content.data?.route;
  return typeof route === 'string' && route.startsWith('/') ? (route as Href) : null;
}

/**
 * Kök yerleşimde bir kez çağrılır: telefonu kaydeder, gelen bildirimde kutuyu tazeler,
 * bildirime dokununca ilgili ekranı açar (uygulama kapalıyken dokunulduysa da).
 */
export function usePushNotifications(signedIn: boolean) {
  const router = useRouter();
  const navigationReady = !!useRootNavigationState()?.key;

  useEffect(() => {
    if (signedIn) void registerPushDevice();
  }, [signedIn]);

  useEffect(() => {
    if (!Notifications) return;
    const subscription = Notifications.addNotificationReceivedListener(() => {
      void queryClient.invalidateQueries({ queryKey: notificationsKeys.all });
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!Notifications || !navigationReady || !signedIn) return;
    const open = (response: NotificationResponse | null) => {
      const route = routeOf(response);
      if (route) router.push(route);
      void queryClient.invalidateQueries({ queryKey: notificationsKeys.all });
    };
    const launch = Notifications.getLastNotificationResponse();
    if (launch) {
      Notifications.clearLastNotificationResponse();
      open(launch);
    }
    const subscription = Notifications.addNotificationResponseReceivedListener(open);
    return () => subscription.remove();
  }, [navigationReady, signedIn, router]);
}
