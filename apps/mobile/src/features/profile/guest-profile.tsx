import { useRouter } from 'expo-router';
import { CalendarDays, MapPin, Settings, Tag, UserRound } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Appear,
  Button,
  IconButton,
  ListGroup,
  ListRow,
  useTabBarSpace,
} from '@/components/ui';
import { useTheme } from '@/theme';

/** Giriş yapmamış (misafir) kullanıcının profil sekmesi */
export function GuestProfile() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const bottom = useTabBarSpace();
  const { colors, spacing } = useTheme();

  return (
    <View
      style={[
        styles.root,
        { paddingTop: insets.top, paddingBottom: bottom, paddingHorizontal: spacing.lg },
      ]}
    >
      <View style={styles.header}>
        <AppText variant="heading" accessibilityRole="header">
          {t('profile.title')}
        </AppText>
        <IconButton
          icon={Settings}
          label={t('profile.settings')}
          onPress={() => router.push('/profile/settings')}
        />
      </View>
      <View style={[styles.center, { gap: spacing.sm }]}>
        <Appear index={0}>
          <View
            style={[
              styles.avatar,
              { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
            ]}
          >
            <UserRound size={36} color={colors.textMuted} />
          </View>
        </Appear>
        <Appear index={1}>
          <AppText variant="title" style={[styles.centerText, { marginTop: spacing.lg }]}>
            {t('profile.guest.title')}
          </AppText>
        </Appear>
        <Appear index={2}>
          <AppText muted style={styles.centerText}>
            {t('profile.guest.text')}
          </AppText>
        </Appear>
        <Appear index={3} style={[styles.perks, { marginTop: spacing.lg }]}>
          <ListGroup>
            <ListRow icon={CalendarDays} title={t('profile.guest.perkEvents')} />
            <ListRow icon={Tag} title={t('profile.guest.perkListings')} />
            <ListRow icon={MapPin} title={t('profile.guest.perkPlaces')} />
          </ListGroup>
        </Appear>
      </View>
      <View style={{ gap: spacing.sm, paddingBottom: spacing.lg }}>
        <Button fullWidth label={t('profile.guest.login')} onPress={() => router.push('/login')} />
        <Button
          fullWidth
          variant="tonal"
          label={t('profile.guest.register')}
          onPress={() => router.push('/register')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  centerText: { textAlign: 'center' },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  perks: { alignSelf: 'stretch' },
});
