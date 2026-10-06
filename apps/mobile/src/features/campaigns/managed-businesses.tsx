import { Role } from '@kampus/shared';
import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { AppText, Avatar, ListGroup, ListRow } from '@/components/ui';
import { useAuth } from '@/core/auth/use-auth';
import { useTheme } from '@/theme';
import { useManagedBusinesses } from './api';

/** Profilde "İşletmelerim": işletme sahibine kampanya yönetimine kısa yol. Sahibi: Üye 5 */
export function ManagedBusinesses() {
  const { t } = useTranslation();
  const router = useRouter();
  const { spacing, colors } = useTheme();
  const { hasRole } = useAuth();
  const managed = useManagedBusinesses(hasRole(Role.BUSINESS));
  if (!managed.data || managed.data.length === 0) return null;
  return (
    <View style={{ gap: spacing.sm, paddingHorizontal: spacing.lg }}>
      <AppText
        variant="small"
        muted
        accessibilityRole="header"
        style={{ letterSpacing: 0.8, paddingHorizontal: spacing.xs }}
      >
        {t('campaigns.managed').toLocaleUpperCase('tr-TR')}
      </AppText>
      <ListGroup>
        {managed.data.map((business) => (
          <ListRow
            key={business.id}
            title={business.name}
            subtitle={t(`campaigns.categories.${business.category}`)}
            trailing={
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <Avatar name={business.name} uri={business.logoUrl} size={32} />
                <ChevronRight size={18} color={colors.textMuted} />
              </View>
            }
            onPress={() =>
              router.push({ pathname: '/businesses/manage/[id]', params: { id: business.id } })
            }
          />
        ))}
      </ListGroup>
    </View>
  );
}
