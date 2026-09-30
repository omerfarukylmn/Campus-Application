import { useTranslation } from 'react-i18next';
import { EmptyState, Screen } from '@/components/ui';

/** İlan listesi (eşya, ev arkadaşı, kayıp eşya) — Sahibi: Üye 5 */
export default function ListingsScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <EmptyState
        title={t('listings.title')}
        description={t('common.comingSoon', { owner: 'Üye 5' })}
      />
    </Screen>
  );
}
