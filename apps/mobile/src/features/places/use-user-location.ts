import type { LatLng } from '@kampus/shared';
import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';
import { Linking } from 'react-native';

/**
 * unknown: henüz sorulmadı · granted: izin var · denied: reddetti (tekrar sorulabilir) ·
 * blocked: tekrar sorulamaz, Ayarlar'dan açılmalı
 */
export type LocationStatus = 'unknown' | 'granted' | 'denied' | 'blocked';

const statusOf = (p: Location.LocationPermissionResponse): LocationStatus =>
  p.granted
    ? 'granted'
    : p.status === 'undetermined'
      ? 'unknown'
      : p.canAskAgain
        ? 'denied'
        : 'blocked';

async function currentPosition(): Promise<LatLng | null> {
  try {
    const last = await Location.getLastKnownPositionAsync({ maxAge: 60_000 });
    const fix =
      last ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
    return { lat: fix.coords.latitude, lng: fix.coords.longitude };
  } catch {
    return null;
  }
}

/**
 * Kullanıcının konumu (harita, mesafe ve yol tarifi için). Sahibi: Üye 4
 * İzin ekran açılınca İSTENMEZ; yalnızca daha önce verildiyse konum alınır. "Konumum"a basınca
 * request() izin ister. Konum sunucuya gönderilmez.
 */
export function useUserLocation() {
  const [status, setStatus] = useState<LocationStatus>('unknown');
  const [position, setPosition] = useState<LatLng | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const permission = await Location.getForegroundPermissionsAsync();
      if (!alive) return;
      setStatus(statusOf(permission));
      if (permission.granted) {
        const pos = await currentPosition();
        if (alive) setPosition(pos);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  /** İzin ister (verilmediyse) ve konumu tazeler; konum dönerse haritayı oraya götürmek için */
  const request = useCallback(async (): Promise<LatLng | null> => {
    const permission = await Location.requestForegroundPermissionsAsync();
    const next = statusOf(permission);
    setStatus(next);
    if (next !== 'granted') return null;
    const pos = await currentPosition();
    setPosition(pos);
    return pos;
  }, []);

  const openSettings = useCallback(() => void Linking.openSettings(), []);

  return { status, position, request, openSettings };
}
