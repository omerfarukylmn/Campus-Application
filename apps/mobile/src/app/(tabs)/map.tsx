import { useTranslation } from 'react-i18next';
import { EmptyState, Screen } from '@/components/ui';

/** Kampüs haritası ve katmanlar — Sahibi: Üye 4 */
export default function MapScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <EmptyState
        title={t('places.title')}
        description={t('common.comingSoon', { owner: 'Üye 4' })}
      />
    </Screen>
  );
}
