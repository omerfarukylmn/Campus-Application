import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { EmptyState, Screen } from '@/components/ui';

/** Kampüs turları — Sahibi: Üye 4 */
export default function ToursScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <Stack.Screen options={{ title: t('tours.title') }} />
      <EmptyState
        title={t('tours.title')}
        description={t('common.comingSoon', { owner: 'Üye 4' })}
      />
    </Screen>
  );
}
