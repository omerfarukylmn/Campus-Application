import { isValidPassword } from '@kampus/shared';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Banner, Button, FormScreen, useSnackbar } from '@/components/ui';
import { errorCode, useChangePassword } from '@/features/auth/api';
import { PasswordField } from '@/features/auth/password-field';
import { PasswordStrength } from '@/features/auth/password-strength';
import { profileKeys } from '@/features/profile/api';
import { queryClient } from '@/core/api/query-client';
import { useTheme } from '@/theme';

/** Şifreyi değiştir (giriş yapmış kullanıcı) — Sahibi: Üye 2 */
export default function ChangePasswordScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const snackbar = useSnackbar();
  const { spacing } = useTheme();
  const change = useChangePassword();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [errors, setErrors] = useState<{ next?: string; repeat?: string }>({});
  const [tries, setTries] = useState(0);
  const wrongCurrent = change.isError && errorCode(change.error) === 'PASSWORD_INCORRECT';

  const submit = () => {
    const found = {
      next: isValidPassword(next) ? undefined : t('auth.errors.passwordRule'),
      repeat: next === repeat ? undefined : t('auth.errors.passwordsMismatch'),
    };
    setErrors(found);
    setTries((n) => n + 1);
    if (found.next || found.repeat) return;
    change.mutate(
      { currentPassword: current, newPassword: next },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: profileKeys.me() });
          snackbar.show(t('profile.changePassword.done'));
          router.back();
        },
        onError: () => setTries((n) => n + 1),
      },
    );
  };

  return (
    <FormScreen
      title={t('profile.changePassword.title')}
      footer={
        <Button
          fullWidth
          label={t('profile.changePassword.submit')}
          onPress={submit}
          loading={change.isPending}
          disabled={!current || !next || !repeat}
        />
      }
    >
      <View style={{ height: spacing.sm }} />
      {change.isError && !wrongCurrent ? <Banner message={change.error.message} /> : null}
      <PasswordField
        label={t('profile.changePassword.current')}
        value={current}
        onChangeText={setCurrent}
        autoComplete="current-password"
        textContentType="password"
        error={wrongCurrent ? change.error.message : undefined}
        shakeKey={tries}
      />
      <View style={{ gap: spacing.sm }}>
        <PasswordField
          label={t('profile.changePassword.new')}
          value={next}
          onChangeText={setNext}
          autoComplete="new-password"
          textContentType="newPassword"
          error={errors.next}
          helper={t('auth.passwordRule')}
          shakeKey={tries}
        />
        <PasswordStrength password={next} />
      </View>
      <PasswordField
        label={t('profile.changePassword.repeat')}
        value={repeat}
        onChangeText={setRepeat}
        autoComplete="new-password"
        textContentType="newPassword"
        error={errors.repeat}
        shakeKey={tries}
      />
    </FormScreen>
  );
}
