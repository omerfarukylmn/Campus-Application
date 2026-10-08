import { useRouter } from 'expo-router';
import { Package } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { AppText, ListGroup, ListRow } from '@/components/ui';
import { useTheme } from '@/theme';
import { useMyListings } from './api';

/** Profilde "İlanlarım": yayındaki ilan sayısı ve İlanlarım ekranına kısa yol. Sahibi: Üye 7 */
export function MyListingsSection() {
  const { t } = useTranslation();
  const router = useRouter();
  const { spacing } = useTheme();
  const active = useMyListings('active');
  const total = active.data?.total ?? 0;
  return (
    <View style={{ gap: spacing.sm, paddingHorizontal: spacing.lg }}>
      <AppText
        variant="small"
        muted
        accessibilityRole="header"
        style={{ letterSpacing: 0.8, paddingHorizontal: spacing.xs }}
      >
        {t('listings.profileSection').toLocaleUpperCase('tr-TR')}
      </AppText>
      <ListGroup>
        <ListRow
          icon={Package}
          title={t('listings.my.title')}
          subtitle={
            total > 0 ? t('listings.profileActive', { count: total }) : t('listings.profileNone')
          }
          onPress={() => router.push(total > 0 ? '/listings/mine' : '/listings/new')}
        />
      </ListGroup>
    </View>
  );
}
