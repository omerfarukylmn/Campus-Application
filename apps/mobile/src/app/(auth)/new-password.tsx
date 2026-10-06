import { isValidPassword } from '@kampus/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText, Appear, Banner, Button, FormScreen } from '@/components/ui';
import { errorCode, useResetPassword } from '@/features/auth/api';
import { PasswordField } from '@/features/auth/password-field';
import { PasswordStrength } from '@/features/auth/password-strength';
import { FormIcon } from '@/features/auth/state-icon';
import { useTheme } from '@/theme';

/** Yeni şifre (şifre sıfırlamanın son adımı) — Sahibi: Üye 2 */
export default function NewPasswordScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { spacing } = useTheme();
  const { token } = useLocalSearchParams<{ token: string }>();
  const reset = useResetPassword();
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [errors, setErrors] = useState<{ password?: string; repeat?: string }>({});
  const [tries, setTries] = useState(0);

  if (reset.isSuccess) {
    return (
      <FormScreen
        footer={
          <Button
            fullWidth
            label={t('auth.newPassword.login')}
            onPress={() => router.dismissTo('/login')}
          />
        }
      >
        <View style={styles.done}>
          <FormIcon icon={Check} tone="success" />
          <Appear index={1}>
            <View style={[styles.center, { gap: spacing.xs, marginTop: spacing.lg }]}>
              <AppText variant="title" accessibilityRole="header">
                {t('auth.newPassword.doneTitle')}
              </AppText>
              <AppText muted style={styles.centerText}>
                {t('auth.newPassword.doneText')}
              </AppText>
            </View>
          </Appear>
        </View>
      </FormScreen>
    );
  }

  const expired = reset.isError && errorCode(reset.error) === 'RESET_TOKEN_INVALID';

  const submit = () => {
    const next = {
      password: isValidPassword(password) ? undefined : t('auth.errors.passwordRule'),
      repeat: password === repeat ? undefined : t('auth.errors.passwordsMismatch'),
    };
    setErrors(next);
    setTries((n) => n + 1);
    if (next.password || next.repeat) return;
    reset.mutate({ resetToken: token ?? '', newPassword: password });
  };

  return (
    <FormScreen
      title={t('auth.newPassword.title')}
      footer={
        expired ? (
          <Button
            fullWidth
            label={t('auth.newPassword.restart')}
            onPress={() => router.replace('/forgot-password')}
          />
        ) : (
          <Button
            fullWidth
            label={t('auth.newPassword.submit')}
            onPress={submit}
            loading={reset.isPending}
          />
        )
      }
    >
      <View style={{ height: spacing.sm }} />
      {reset.isError ? <Banner message={reset.error.message} /> : null}
      <View style={{ gap: spacing.sm }}>
        <PasswordField
          label={t('auth.newPassword.password')}
          value={password}
          onChangeText={setPassword}
          autoComplete="new-password"
          textContentType="newPassword"
          error={errors.password}
          helper={t('auth.passwordRule')}
          shakeKey={tries}
        />
        <PasswordStrength password={password} />
      </View>
      <PasswordField
        label={t('auth.newPassword.repeat')}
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

const styles = StyleSheet.create({
  done: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center' },
  centerText: { textAlign: 'center' },
});
