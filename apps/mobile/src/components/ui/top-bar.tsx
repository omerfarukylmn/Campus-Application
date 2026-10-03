import { useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';
import { AppText } from './app-text';
import { IconButton } from './icon-button';

export interface TopBarProps {
  title: string;
  /** Sağdaki öğe (ör. IconButton) */
  right?: ReactNode;
  /** Varsayılan: bir önceki ekrana döner */
  onBack?: () => void;
  /** Ekranın en üstündeyse durum çubuğu kadar boşluk bırakır (varsayılan açık) */
  safeTop?: boolean;
}

/**
 * Alt ekranların üst barı: geri · ortada başlık · sağ öğe (56 px).
 * Stack başlığını kapatıp bunu kullanın: <Stack.Screen options={{ headerShown: false }} />
 */
export function TopBar({ title, right, onBack, safeTop = true }: TopBarProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: safeTop ? insets.top : 0,
          paddingHorizontal: spacing.sm,
          backgroundColor: colors.background,
        },
      ]}
    >
      <View style={styles.bar}>
        <IconButton
          icon={ChevronLeft}
          tone="plain"
          label={t('common.back')}
          onPress={onBack ?? (() => router.back())}
        />
        <AppText variant="heading" numberOfLines={1} style={styles.title}>
          {title}
        </AppText>
        <View style={styles.side}>{right}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignSelf: 'stretch' },
  bar: { height: 56, flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, textAlign: 'center' },
  side: { width: 44, alignItems: 'flex-end' },
});
