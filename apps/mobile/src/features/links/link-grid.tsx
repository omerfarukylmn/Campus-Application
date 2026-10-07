import type { LucideIcon } from 'lucide-react-native';
import {
  Bus,
  CalendarRange,
  GraduationCap,
  Laptop,
  Library,
  Link2,
  Mail,
  Utensils,
} from 'lucide-react-native';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Appear, EmptyState, ErrorState, PressableScale, Skeleton } from '@/components/ui';
import { useTheme } from '@/theme';
import { type Link, useLinks } from './use-links';

/** API'deki ikon adı → ikon. Bilinmeyen ad için zincir ikonu. */
const ICONS: Record<string, LucideIcon> = {
  school: GraduationCap,
  laptop: Laptop,
  library: Library,
  calendar: CalendarRange,
  mail: Mail,
  food: Utensils,
  bus: Bus,
};

/** iPhone'da iosUrl, Android'de androidUrl (ör. mağazadaki uygulama sayfası); yoksa url */
const urlFor = (link: Link) =>
  Platform.select({ ios: link.iosUrl, android: link.androidUrl, default: null }) ?? link.url;

/** Anasayfadaki önemli linkler: 3 sütun, surfaceMuted daire içinde ikon. Yükleniyor/hata/boş halleriyle. Sahibi: Üye 1 */
export function LinkGrid() {
  const { t } = useTranslation();
  const { colors, spacing, motion } = useTheme();
  const { data, isPending, error, refetch } = useLinks();

  if (isPending) {
    return (
      <View style={styles.grid}>
        {Array.from({ length: 6 }, (_, i) => (
          <View key={i} style={[styles.cell, { gap: spacing.sm, paddingTop: spacing.sm }]}>
            <Skeleton width={56} height={56} radius={28} />
            <Skeleton width={64} height={12} />
          </View>
        ))}
      </View>
    );
  }
  if (error) return <ErrorState message={error.message} onRetry={() => void refetch()} />;
  if (data.length === 0) return <EmptyState title={t('links.empty')} />;

  return (
    <View style={styles.grid}>
      {data.map((link: Link, i) => {
        const Icon = (link.icon && ICONS[link.icon]) || Link2;
        return (
          <Appear key={link.id} index={i} style={styles.cell}>
            <PressableScale
              accessibilityRole="link"
              accessibilityLabel={link.title}
              onPress={() => void Linking.openURL(urlFor(link))}
              scaleTo={motion.pressScale.button}
              style={[styles.link, { gap: spacing.sm, paddingTop: spacing.sm }]}
            >
              <View style={[styles.circle, { backgroundColor: colors.surfaceMuted }]}>
                <Icon size={24} color={colors.primary} />
              </View>
              <AppText variant="small" numberOfLines={2} style={styles.label}>
                {link.title}
              </AppText>
            </PressableScale>
          </Appear>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 },
  cell: { width: '33.333%', alignItems: 'center' },
  link: { minHeight: 96, alignItems: 'center', borderRadius: 20, paddingHorizontal: 4 },
  circle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { textAlign: 'center' },
});
