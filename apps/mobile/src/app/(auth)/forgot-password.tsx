import { isUniversityEmail } from '@kampus/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { KeyRound } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { AppText, Badge, Banner, Button, FormScreen, TextField } from '@/components/ui';
import { errorCode, errorDetail, useForgotPassword } from '@/features/auth/api';
import { FormIcon } from '@/features/auth/state-icon';
import { useTheme } from '@/theme';

/** Şifre sıfırlama: e-posta → kod (verify, purpose=reset) → yeni şifre. Sahibi: Üye 2 */
export default function ForgotPasswordScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { spacing } = useTheme();
  const params = useLocalSearchParams<{ email?: string }>();
  const forgot = useForgotPassword();
  const [email, setEmail] = useState(params.email ?? '');
  const [emailError, setEmailError] = useState<string>();
  const [tries, setTries] = useState(0);

  const goToCode = (resendAt: string) =>
    router.push({
      pathname: '/verify',
      params: { email: email.trim().toLowerCase(), purpose: 'reset', resendAt },
    });

  const submit = () => {
    if (!isUniversityEmail(email)) {
      setEmailError(t('auth.errors.emailDomain'));
      setTries((n) => n + 1);
      return;
    }
    setEmailError(undefined);
    forgot.mutate(email, {
      onSuccess: (sent) => goToCode(sent.resendAvailableAt),
      onError: (error) => {
        // Az önce kod istendiyse yeni kod beklemeden kod ekranına geç
        if (errorCode(error) === 'CODE_RESEND_TOO_SOON') {
          const seconds = errorDetail<number>(error, 'retryAfterSeconds') ?? 60;
          goToCode(new Date(Date.now() + seconds * 1000).toISOString());
        }
      },
    });
  };

  return (
    <FormScreen
      title={t('auth.forgot.title')}
      footer={
        <>
          <Button
            fullWidth
            label={t('auth.forgot.submit')}
            onPress={submit}
            loading={forgot.isPending}
          />
          <Button
            fullWidth
            variant="text"
            label={t('auth.forgot.back')}
            onPress={() => router.back()}
          />
        </>
      }
    >
      <View style={{ marginTop: spacing.xl, gap: spacing.xs }}>
        <FormIcon icon={KeyRound} />
        <AppText variant="title" accessibilityRole="header" style={{ marginTop: spacing.lg }}>
          {t('auth.forgot.heading')}
        </AppText>
        <AppText muted>{t('auth.forgot.text')}</AppText>
      </View>
      {forgot.isError && errorCode(forgot.error) !== 'CODE_RESEND_TOO_SOON' ? (
        <Banner message={forgot.error.message} />
      ) : null}
      <TextField
        label={t('auth.email')}
        placeholder={t('auth.emailPlaceholder')}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="username"
        returnKeyType="send"
        onSubmitEditing={submit}
        error={emailError}
        shakeKey={tries}
      />
      <View style={{ alignItems: 'flex-start' }}>
        <Badge tone="neutral" label={t('auth.forgot.validity')} />
      </View>
    </FormScreen>
  );
}
