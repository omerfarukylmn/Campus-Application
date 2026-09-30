import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { EmptyState, Screen } from '@/components/ui';

/** Global arama — Sahibi: Üye 1 */
export default function SearchScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <Stack.Screen options={{ title: t('search.title') }} />
      <EmptyState
        title={t('search.title')}
        description={t('common.comingSoon', { owner: 'Üye 1' })}
      />
    </Screen>
  );
}
