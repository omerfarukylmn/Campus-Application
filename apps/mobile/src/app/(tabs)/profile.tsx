import { useTranslation } from 'react-i18next';
import { EmptyState, Screen } from '@/components/ui';

/** Profil ve ayarlar — Sahibi: Üye 2 */
export default function ProfileScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <EmptyState
        title={t('profile.title')}
        description={t('common.comingSoon', { owner: 'Üye 2' })}
      />
    </Screen>
  );
}
