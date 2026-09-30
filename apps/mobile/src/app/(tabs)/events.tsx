import { useTranslation } from 'react-i18next';
import { EmptyState, Screen } from '@/components/ui';

/** Etkinlik listesi — Sahibi: Üye 3 */
export default function EventsScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <EmptyState
        title={t('events.title')}
        description={t('common.comingSoon', { owner: 'Üye 3' })}
      />
    </Screen>
  );
}
