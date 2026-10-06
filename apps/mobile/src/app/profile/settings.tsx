import { formatDateTimeTr } from '@kampus/shared';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  BookOpen,
  Lock,
  LogOut,
  Moon,
  Smartphone,
  Sun,
  Trash2,
} from 'lucide-react-native';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Button,
  Card,
  Checkbox,
  Dialog,
  ListGroup,
  ListRow,
  Segmented,
  TopBar,
  useSnackbar,
} from '@/components/ui';
import { useAuth } from '@/core/auth/use-auth';
import { type ThemePreference, usePreferences } from '@/core/preferences';
import { signOut } from '@/features/auth/api';
import { NotificationSettingsGroup } from '@/features/notifications/notification-settings';
import { useDeleteAccount, useMyProfile } from '@/features/profile/api';
import { useTheme } from '@/theme';

/**
 * Ayarlar — Sahibi: Üye 2
 * Misafir yalnızca temayı ve KVKK metnini görür. Bildirim tercihleri notifications modülünden gelir.
 */
export default function SettingsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const { user, isSignedIn } = useAuth();
  const { theme, setTheme } = usePreferences();
  const profile = useMyProfile(isSignedIn);
  const [dialog, setDialog] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const themes: [ThemePreference, string, typeof Sun][] = [
    ['light', t('profile.settingsScreen.themeLight'), Sun],
    ['dark', t('profile.settingsScreen.themeDark'), Moon],
    ['system', t('profile.settingsScreen.themeSystem'), Smartphone],
  ];
  const passwordChangedAt = profile.data?.passwordChangedAt;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar title={t('profile.settings')} />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}>
        <Group title={t('profile.settingsScreen.theme')}>
          <Card>
            <Segmented items={themes} value={theme} onChange={setTheme} />
          </Card>
        </Group>

        {isSignedIn ? (
          <>
            <Group title={t('notifications.settings.group')}>
              <NotificationSettingsGroup />
            </Group>

            <Group title={t('profile.settingsScreen.privacy')}>
              <ListGroup>
                <ListRow
                  icon={Lock}
                  title={t('profile.settingsScreen.changePassword')}
                  subtitle={
                    passwordChangedAt
                      ? t('profile.settingsScreen.passwordChangedAt', {
                          date: formatDateTimeTr(passwordChangedAt),
                        })
                      : undefined
                  }
                  onPress={() => router.push('/profile/change-password')}
                />
                <ListRow
                  icon={BookOpen}
                  title={t('profile.settingsScreen.kvkk')}
                  onPress={() => router.push('/legal/kvkk')}
                />
              </ListGroup>
            </Group>

            <Group title={t('profile.settingsScreen.account')}>
              <ListGroup>
                <ListRow
                  icon={LogOut}
                  tone="neutral"
                  title={t('profile.settingsScreen.signOut')}
                  onPress={() => void signOut()}
                />
                <ListRow
                  icon={Trash2}
                  tone="danger"
                  title={t('profile.settingsScreen.deleteAccount')}
                  onPress={() => {
                    setConfirmed(false);
                    setDialog(true);
                  }}
                />
              </ListGroup>
            </Group>
          </>
        ) : (
          <Group title={t('profile.settingsScreen.kvkk')}>
            <ListGroup>
              <ListRow
                icon={BookOpen}
                title={t('profile.settingsScreen.kvkk')}
                onPress={() => router.push('/legal/kvkk')}
              />
            </ListGroup>
          </Group>
        )}

        <AppText variant="caption" muted style={{ textAlign: 'center', marginTop: spacing.xl }}>
          {[
            t('profile.settingsScreen.version', {
              version: Constants.expoConfig?.version ?? '1.0.0',
            }),
            user?.email,
          ]
            .filter(Boolean)
            .join(' · ')}
        </AppText>
      </ScrollView>

      <DeleteAccountDialog
        visible={dialog}
        confirmed={confirmed}
        onConfirmChange={setConfirmed}
        onClose={() => setDialog(false)}
      />
    </View>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  const { spacing } = useTheme();
  return (
    <View style={{ marginTop: spacing.xl, paddingHorizontal: spacing.lg, gap: spacing.sm }}>
      <AppText
        variant="small"
        muted
        accessibilityRole="header"
        style={{ textTransform: 'uppercase', letterSpacing: 0.8, paddingHorizontal: spacing.xs }}
      >
        {title}
      </AppText>
      {children}
    </View>
  );
}

function DeleteAccountDialog({
  visible,
  confirmed,
  onConfirmChange,
  onClose,
}: {
  visible: boolean;
  confirmed: boolean;
  onConfirmChange: (value: boolean) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const snackbar = useSnackbar();
  const remove = useDeleteAccount();

  return (
    <Dialog
      visible={visible}
      onClose={onClose}
      icon={AlertTriangle}
      tone="danger"
      title={t('profile.settingsScreen.deleteTitle')}
      description={remove.isError ? remove.error.message : t('profile.settingsScreen.deleteText')}
      actions={
        <>
          <Button
            fullWidth
            variant="tonal"
            label={t('profile.settingsScreen.deleteCancel')}
            onPress={onClose}
          />
          <Button
            fullWidth
            variant="danger"
            label={t('profile.settingsScreen.deleteSubmit')}
            disabled={!confirmed}
            loading={remove.isPending}
            onPress={() =>
              remove.mutate(undefined, {
                onSuccess: () => snackbar.show(t('profile.settingsScreen.deleted')),
              })
            }
          />
        </>
      }
    >
      <Checkbox tone="danger" checked={confirmed} onChange={onConfirmChange}>
        {t('profile.settingsScreen.deleteConfirm')}
      </Checkbox>
    </Dialog>
  );
}
