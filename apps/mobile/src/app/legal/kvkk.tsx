import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui';
import { useTheme } from '@/theme';

/**
 * KVKK aydınlatma metni — Sahibi: Üye 2
 * Metin i18n/tr/auth.json → auth.kvkk içinde. Yayından önce üniversitenin hukuk birimine onaylatılmalı.
 */
export default function KvkkScreen() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const sections = t('auth.kvkk.sections', { returnObjects: true }) as {
    title: string;
    text: string;
  }[];

  return (
    <>
      <Stack.Screen options={{ title: t('auth.kvkk.title'), presentation: 'modal' }} />
      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: insets.bottom + spacing.xl,
          gap: spacing.xl,
        }}
      >
        <AppText muted>{t('auth.kvkk.intro')}</AppText>
        {sections.map((section) => (
          <View key={section.title} style={{ gap: spacing.xs }}>
            <AppText variant="heading" accessibilityRole="header">
              {section.title}
            </AppText>
            <AppText>{section.text}</AppText>
          </View>
        ))}
      </ScrollView>
    </>
  );
}
