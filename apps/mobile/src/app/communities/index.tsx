import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { EmptyState, Screen } from '@/components/ui';

/** Topluluk listesi — Sahibi: Üye 3 */
export default function CommunitiesScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <Stack.Screen options={{ title: t('communities.title') }} />
      <EmptyState
        title={t('communities.title')}
        description={t('common.comingSoon', { owner: 'Üye 3' })}
      />
    </Screen>
  );
}
