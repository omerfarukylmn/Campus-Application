import { Role } from '@kampus/shared';
import { useRouter } from 'expo-router';
import { BedDouble } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { AppText, ListGroup, ListRow, type Tone } from '@/components/ui';
import { useAuth } from '@/core/auth/use-auth';
import { useTheme } from '@/theme';
import { type ManagedDorm, useManagedDorms } from './api';

const STATUS_TONE: Record<NonNullable<ManagedDorm['lastRevisionStatus']>, Tone> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
};

/** Profilde "Yurtlarım": yurt yetkilisine güncelleme ekranına kısa yol. Sahibi: Üye 6 */
export function ManagedDorms() {
  const { t } = useTranslation();
  const router = useRouter();
  const { spacing } = useTheme();
  const { hasRole } = useAuth();
  const managed = useManagedDorms(hasRole(Role.DORM_MANAGER));
  if (!managed.data || managed.data.length === 0) return null;
  return (
    <View style={{ gap: spacing.sm, paddingHorizontal: spacing.lg }}>
      <AppText
        variant="small"
        muted
        accessibilityRole="header"
        style={{ letterSpacing: 0.8, paddingHorizontal: spacing.xs }}
      >
        {t('dorms.managed').toLocaleUpperCase('tr-TR')}
      </AppText>
      <ListGroup>
        {managed.data.map((dorm) => (
          <ListRow
            key={dorm.id}
            icon={BedDouble}
            tone={dorm.lastRevisionStatus ? STATUS_TONE[dorm.lastRevisionStatus] : 'neutral'}
            title={dorm.name}
            subtitle={t(`dorms.managedStatus.${dorm.lastRevisionStatus ?? 'none'}`)}
            onPress={() => router.push({ pathname: '/dorms/edit/[id]', params: { id: dorm.id } })}
          />
        ))}
      </ListGroup>
    </View>
  );
}
