import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { EmptyState, Screen } from '@/components/ui';

/** Etkinlik detayı — Sahibi: Üye 3 */
export default function EventDetailScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <Stack.Screen options={{ title: t('events.detailTitle') }} />
      <EmptyState
        title={t('events.detailTitle')}
        description={t('common.comingSoon', { owner: 'Üye 3' })}
      />
    </Screen>
  );
}
