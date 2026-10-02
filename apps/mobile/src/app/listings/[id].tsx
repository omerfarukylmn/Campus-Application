import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { EmptyState, Screen } from '@/components/ui';

/** İlan detayı — Sahibi: Üye 7 */
export default function ListingDetailScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <Stack.Screen options={{ title: t('listings.detailTitle') }} />
      <EmptyState
        title={t('listings.detailTitle')}
        description={t('common.comingSoon', { owner: 'Üye 7' })}
      />
    </Screen>
  );
}
