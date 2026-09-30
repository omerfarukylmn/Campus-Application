import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { EmptyState, Screen } from '@/components/ui';

/** Bildirim listesi — Sahibi: Üye 1 */
export default function NotificationsScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <Stack.Screen options={{ title: t('notifications.title') }} />
      <EmptyState
        title={t('notifications.title')}
        description={t('common.comingSoon', { owner: 'Üye 1' })}
      />
    </Screen>
  );
}
