import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { EmptyState, Screen } from '@/components/ui';

/** İndirim ve kampanyalar — Sahibi: Üye 5 */
export default function CampaignsScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <Stack.Screen options={{ title: t('campaigns.title') }} />
      <EmptyState
        title={t('campaigns.title')}
        description={t('common.comingSoon', { owner: 'Üye 5' })}
      />
    </Screen>
  );
}
