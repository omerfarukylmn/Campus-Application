import { type Href, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { AppText, Card, Screen } from '@/components/ui';
import { LinkGrid } from '@/features/links/link-grid';
import { linksKeys } from '@/features/links/use-links';
import { useTheme } from '@/theme';

const QUICK_ACCESS: { href: Href; i18nKey: string }[] = [
  { href: '/menu', i18nKey: 'menu.title' },
  { href: '/campaigns', i18nKey: 'campaigns.title' },
  { href: '/communities', i18nKey: 'communities.title' },
  { href: '/dorms', i18nKey: 'dorms.title' },
  { href: '/tours', i18nKey: 'tours.title' },
  { href: '/notifications', i18nKey: 'notifications.title' },
];

/**
 * Anasayfa — Sahibi: Üye 1
 * Diğer modüllerin kartları (günün menüsü, yaklaşan etkinlikler, kampanya şeridi) hazır oldukça
 * o modülün features/<modul> klasöründen bileşen olarak buraya eklenir.
 */
export default function HomeScreen() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const queryClient = useQueryClient();

  return (
    <Screen
      scroll
      onRefresh={() => void queryClient.invalidateQueries({ queryKey: linksKeys.all })}
    >
      <AppText variant="title">{t('common.appName')}</AppText>

      <AppText variant="heading">{t('common.home.quickAccess')}</AppText>
      <View style={[styles.grid, { gap: spacing.sm }]}>
        {QUICK_ACCESS.map((item) => (
          <View key={item.i18nKey} style={styles.cell}>
            <Card onPress={() => router.push(item.href)} accessibilityLabel={t(item.i18nKey)}>
              <AppText variant="label">{t(item.i18nKey)}</AppText>
            </Card>
          </View>
        ))}
      </View>

      <AppText variant="heading">{t('common.home.importantLinks')}</AppText>
      <LinkGrid />
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { flexBasis: '48%', flexGrow: 1 },
});
