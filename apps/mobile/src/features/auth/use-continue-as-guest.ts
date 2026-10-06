import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { usePreferences } from '@/core/preferences';

/**
 * "Misafir olarak devam et": misafir modunu açar ve uygulamaya geçer.
 * Geçiş, kök yerleşim yeni izinle yeniden çizildikten sonra (effect içinde) yapılır;
 * aynı anda yapılırsa uygulama ekranları henüz açılmamış olur.
 */
export function useContinueAsGuest(): () => void {
  const router = useRouter();
  const guest = usePreferences((s) => s.guest);
  const setGuest = usePreferences((s) => s.setGuest);
  const [requested, setRequested] = useState(false);

  useEffect(() => {
    if (requested && guest) router.replace('/');
  }, [requested, guest, router]);

  return () => {
    setGuest(true);
    setRequested(true);
  };
}
