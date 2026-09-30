import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { EmptyState, Screen } from '@/components/ui';

/** Yurt listesi ve harita görünümü — Sahibi: Üye 6 */
export default function DormsScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <Stack.Screen options={{ title: t('dorms.title') }} />
      <EmptyState
        title={t('dorms.title')}
        description={t('common.comingSoon', { owner: 'Üye 6' })}
      />
    </Screen>
  );
}
