import { Role } from '@kampus/shared';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { AppText, ListGroup } from '@/components/ui';
import { useAuth } from '@/core/auth/use-auth';
import { useTheme } from '@/theme';
import { useManagedCommunities } from './api';
import { CommunityRow } from './community-row';

/** Profilde "Yönettiğim topluluklar": topluluk yöneticisine kendi topluluklarına kısa yol */
export function ManagedCommunities() {
  const { t } = useTranslation();
  const router = useRouter();
  const { spacing } = useTheme();
  const { hasRole } = useAuth();
  const managed = useManagedCommunities(hasRole(Role.COMMUNITY_MANAGER));
  if (!managed.data || managed.data.length === 0) return null;
  return (
    <View style={{ gap: spacing.sm, paddingHorizontal: spacing.lg }}>
      <AppText
        variant="small"
        muted
        accessibilityRole="header"
        style={{ textTransform: 'uppercase', letterSpacing: 0.8, paddingHorizontal: spacing.xs }}
      >
        {t('communities.managed')}
      </AppText>
      <ListGroup>
        {managed.data.map((community) => (
          <CommunityRow
            key={community.id}
            community={community}
            onPress={() =>
              router.push({ pathname: '/communities/[id]', params: { id: community.id } })
            }
          />
        ))}
      </ListGroup>
    </View>
  );
}
