import { isUniversityEmail, toLoginEmail } from '@kampus/shared';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText, Appear, Banner, Button, FormScreen, TextField } from '@/components/ui';
import { errorCode, errorDetail, useLogin } from '@/features/auth/api';
import { Brand } from '@/features/auth/brand';
import { PasswordField } from '@/features/auth/password-field';
import { useContinueAsGuest } from '@/features/auth/use-continue-as-guest';
import { useTheme } from '@/theme';

/** Giriş — Sahibi: Üye 2 */
export default function LoginScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors, spacing } = useTheme();
  const continueAsGuest = useContinueAsGuest();
  const login = useLogin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string>();
  const [tries, setTries] = useState(0);

  const code = login.isError ? errorCode(login.error) : undefined;
  const failed = login.isError && code !== 'EMAIL_NOT_VERIFIED';
  // Sunucu/bağlantı hatasında kutular kırmızı olmaz; yalnızca üstteki açıklama görünür
  const wrongCredentials = code === 'INVALID_CREDENTIALS' || code === 'ACCOUNT_LOCKED';
  const canSubmit = email.trim().length > 0 && password.length > 0;

  const submit = () => {
    // Yalnızca kullanıcı adı yazıldıysa (omerfarukyelman) sonuna @firat.edu.tr eklenir
    const address = toLoginEmail(email);
    if (!isUniversityEmail(address)) {
      setEmailError(t('auth.errors.emailDomain'));
      setTries((n) => n + 1);
      return;
    }
    setEmailError(undefined);
    login.mutate(
      { email: address, password },
      {
        onError: (error) => {
          setTries((n) => n + 1);
          if (errorCode(error) === 'EMAIL_NOT_VERIFIED') {
            router.push({
              pathname: '/verify',
              params: {
                email: address,
                purpose: 'verify',
                resendAt: errorDetail<string>(error, 'resendAvailableAt') ?? '',
              },
            });
          }
        },
      },
    );
  };

  return (
    <FormScreen>
      <Appear index={0}>
        <View style={{ paddingTop: spacing.xxl, gap: spacing.xs }}>
          <Brand />
          <AppText variant="title" accessibilityRole="header" style={{ marginTop: spacing.xl }}>
            {t('auth.login.title')}
          </AppText>
          <AppText muted>{t('auth.login.subtitle')}</AppText>
        </View>
      </Appear>

      <Appear index={1}>
        <View style={{ gap: spacing.lg, marginTop: spacing.md }}>
          {failed ? <Banner message={login.error.message} /> : null}
          <TextField
            label={t('auth.login.emailLabel')}
            placeholder={t('auth.emailPlaceholder')}
            helper={emailError ? undefined : t('auth.login.emailHelper')}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="username"
            returnKeyType="next"
            error={emailError}
            invalid={wrongCredentials}
            shakeKey={tries}
          />
          <PasswordField
            label={t('auth.password')}
            placeholder={t('auth.passwordPlaceholder')}
            value={password}
            onChangeText={setPassword}
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={canSubmit ? submit : undefined}
            invalid={wrongCredentials}
            shakeKey={tries}
          />
          <View style={styles.forgot}>
            <Button
              variant="text"
              label={t('auth.login.forgot')}
              onPress={() =>
                router.push({ pathname: '/forgot-password', params: { email: email.trim() } })
              }
            />
          </View>
          <Button
            fullWidth
            label={t('auth.login.submit')}
            onPress={submit}
            loading={login.isPending}
            disabled={!canSubmit}
          />
        </View>
      </Appear>

      <View style={styles.spacer} />

      <Appear index={2}>
        <View style={{ gap: spacing.lg }}>
          <View style={[styles.divider, { gap: spacing.md }]}>
            <View style={[styles.line, { backgroundColor: colors.outline }]} />
            <AppText variant="caption" muted>
              {t('auth.login.or')}
            </AppText>
            <View style={[styles.line, { backgroundColor: colors.outline }]} />
          </View>
          <Button
            fullWidth
            variant="tonal"
            label={t('auth.login.guest')}
            onPress={continueAsGuest}
          />
          <View style={styles.registerRow}>
            <AppText variant="caption" muted>
              {t('auth.login.noAccount')}
            </AppText>
            <Button
              variant="text"
              label={t('auth.login.register')}
              onPress={() => router.push('/register')}
            />
          </View>
        </View>
      </Appear>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  forgot: { alignItems: 'flex-end', marginTop: -8 },
  spacer: { flex: 1, minHeight: 24 },
  divider: { flexDirection: 'row', alignItems: 'center' },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
  registerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
});
