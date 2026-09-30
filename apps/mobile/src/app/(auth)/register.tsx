import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { EmptyState, Screen } from '@/components/ui';

/** Kayıt ve e-posta doğrulama — Sahibi: Üye 2 */
export default function RegisterScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <Stack.Screen options={{ title: t('auth.registerTitle') }} />
      <EmptyState
        title={t('auth.registerTitle')}
        description={t('common.comingSoon', { owner: 'Üye 2' })}
      />
    </Screen>
  );
}
