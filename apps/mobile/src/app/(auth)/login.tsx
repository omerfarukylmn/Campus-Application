import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { EmptyState, Screen } from '@/components/ui';

/** Giriş — Sahibi: Üye 2 */
export default function LoginScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <Stack.Screen options={{ title: t('auth.title') }} />
      <EmptyState
        title={t('auth.title')}
        description={t('common.comingSoon', { owner: 'Üye 2' })}
      />
    </Screen>
  );
}
