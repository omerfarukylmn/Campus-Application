import { Linking, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Card, EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { useTheme } from '@/theme';
import { type Link, useLinks } from './use-links';

/** Anasayfadaki önemli linkler ızgarası: yükleniyor, hata ve boş durumlarıyla. Sahibi: Üye 1 */
export function LinkGrid() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const { data, isPending, error, refetch } = useLinks();

  if (isPending) {
    return (
      <View style={{ gap: spacing.sm }}>
        <Skeleton height={56} />
        <Skeleton height={56} />
      </View>
    );
  }
  if (error) return <ErrorState message={error.message} onRetry={() => void refetch()} />;
  if (data.length === 0) return <EmptyState title={t('links.empty')} />;

  return (
    <View style={[styles.grid, { gap: spacing.sm }]}>
      {data.map((link: Link) => (
        <View key={link.id} style={styles.cell}>
          <Card onPress={() => void Linking.openURL(link.url)} accessibilityLabel={link.title}>
            <AppText variant="label">{link.title}</AppText>
          </Card>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { flexBasis: '48%', flexGrow: 1 },
});
