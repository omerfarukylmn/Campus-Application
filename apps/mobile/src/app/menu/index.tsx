import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { EmptyState, Screen } from '@/components/ui';

/** Günlük ve haftalık yemek menüsü — Sahibi: Üye 5 */
export default function MenuScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <Stack.Screen options={{ title: t('menu.title') }} />
      <EmptyState
        title={t('menu.title')}
        description={t('common.comingSoon', { owner: 'Üye 5' })}
      />
    </Screen>
  );
}
