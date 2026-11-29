import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { createJSONStorage } from 'zustand/middleware';

/**
 * Zustand persist için telefonun güvenli deposu (iOS Keychain, Android Keystore). Sahibi: Üye 4
 * Okuma hata verirse (ör. uygulama yeniden kurulduktan sonra bozulmuş anahtar) boş kabul edilir;
 * aksi halde store hiç "yüklendi" durumuna geçmez ve uygulama açılış ekranında kalır.
 * Tarayıcıda (yalnızca geliştirme önizlemesi) SecureStore olmadığı için localStorage kullanılır.
 */
export const secureStorage =
  Platform.OS === 'web'
    ? createJSONStorage(() => localStorage)
    : createJSONStorage(() => ({
        getItem: (name: string) => SecureStore.getItemAsync(name).catch(() => null),
        setItem: (name: string, value: string) =>
          SecureStore.setItemAsync(name, value).catch(() => undefined),
        removeItem: (name: string) => SecureStore.deleteItemAsync(name).catch(() => undefined),
      }));
