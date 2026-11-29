import { useRouter } from 'expo-router';
import { Lock } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText, Button, Sheet } from '@/components/ui';
import { useTheme } from '@/theme';

/** Misafir "İlan ver"e basınca: giriş / kayıt — Tasarım: Ads.tsx → GuestSheet */
export function ListingsGuestSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors, spacing } = useTheme();
  const go = (path: '/login' | '/register') => {
    onClose();
    router.push(path);
  };
  return (
    <Sheet visible={visible} onClose={onClose}>
      <View style={[styles.center, { gap: spacing.sm }]}>
        <View style={[styles.icon, { backgroundColor: colors.primaryContainer }]}>
          <Lock size={32} color={colors.onPrimaryContainer} />
        </View>
        <AppText variant="heading" style={[styles.text, { marginTop: spacing.sm }]}>
          {t('listings.guest.title')}
        </AppText>
        <AppText muted style={styles.text}>
          {t('listings.guest.text')}
        </AppText>
      </View>
      <View style={{ gap: spacing.sm, marginTop: spacing.xl }}>
        <Button fullWidth label={t('listings.guest.login')} onPress={() => go('/login')} />
        <Button
          fullWidth
          variant="tonal"
          label={t('listings.guest.register')}
          onPress={() => go('/register')}
        />
        <Button fullWidth variant="text" label={t('listings.guest.later')} onPress={onClose} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
  icon: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  text: { textAlign: 'center', maxWidth: 320 },
});
