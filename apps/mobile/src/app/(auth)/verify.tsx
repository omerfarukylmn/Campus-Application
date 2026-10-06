import { useLocalSearchParams, useRouter } from 'expo-router';
import { MailCheck } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { AppText, Button, enter, FormScreen, useSnackbar } from '@/components/ui';
import {
  useForgotPassword,
  useResendVerification,
  useVerifyEmail,
  useVerifyResetCode,
} from '@/features/auth/api';
import { CodeInput } from '@/features/auth/code-input';
import { FormIcon } from '@/features/auth/state-icon';
import { formatSeconds, useCountdown } from '@/features/auth/use-countdown';
import { fontFamily, useTheme } from '@/theme';

/**
 * Kod girişi — Sahibi: Üye 2
 * purpose=verify: kayıt sonrası e-posta doğrulama (başarılıysa oturum açılır, uygulamaya geçilir)
 * purpose=reset: şifre sıfırlama kodu (başarılıysa yeni şifre ekranına geçilir)
 */
export default function VerifyScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const snackbar = useSnackbar();
  const { colors, spacing } = useTheme();
  const params = useLocalSearchParams<{ email: string; purpose?: string; resendAt?: string }>();
  const email = params.email ?? '';
  const reset = params.purpose === 'reset';

  const verifyEmail = useVerifyEmail();
  const verifyReset = useVerifyResetCode();
  const resendVerification = useResendVerification();
  const resendReset = useForgotPassword();
  const verify = reset ? verifyReset : verifyEmail;
  const resend = reset ? resendReset : resendVerification;

  const [code, setCode] = useState('');
  const [resendAt, setResendAt] = useState(params.resendAt || undefined);
  const [tries, setTries] = useState(0);
  const left = useCountdown(resendAt);

  const submit = (value = code) => {
    if (value.length !== 6 || verify.isPending) return;
    const input = { email, code: value };
    const onError = () => {
      setTries((n) => n + 1);
      setCode('');
    };
    if (reset) {
      verifyReset.mutate(input, {
        onSuccess: ({ resetToken }) =>
          router.replace({ pathname: '/new-password', params: { token: resetToken } }),
        onError,
      });
    } else {
      // Başarılı olunca oturum açılır; kök yerleşim uygulamaya kendisi geçer
      verifyEmail.mutate(input, { onError });
    }
  };

  const sendAgain = () =>
    resend.mutate(email, {
      onSuccess: (sent) => {
        setResendAt(sent.resendAvailableAt);
        verify.reset();
        snackbar.show(t('auth.verify.resent'));
      },
      onError: (error) => snackbar.show(error.message),
    });

  return (
    <FormScreen
      title={t(reset ? 'auth.verify.resetTitle' : 'auth.verify.title')}
      footer={
        <Button
          fullWidth
          label={t('auth.verify.submit')}
          onPress={() => submit()}
          loading={verify.isPending}
          disabled={code.length !== 6}
        />
      }
    >
      <View style={{ marginTop: spacing.xl, gap: spacing.xs }}>
        <FormIcon icon={MailCheck} />
        <AppText variant="title" accessibilityRole="header" style={{ marginTop: spacing.lg }}>
          {t('auth.verify.heading')}
        </AppText>
        <AppText muted>
          <AppText style={{ fontFamily: fontFamily.semibold }}>{email}</AppText>
          {t('auth.verify.sentSuffix')}
        </AppText>
      </View>

      <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
        <CodeInput
          value={code}
          onChange={(value) => {
            setCode(value);
            if (verify.isError) verify.reset();
          }}
          onComplete={submit}
          error={verify.isError}
          shakeKey={tries}
          disabled={verify.isPending}
          accessibilityLabel={t('auth.verify.codeLabel')}
        />
        {verify.isError ? (
          <Animated.View key={tries} entering={enter.drop()}>
            <AppText
              variant="caption"
              style={{ color: colors.danger }}
              accessibilityLiveRegion="polite"
            >
              {verify.error.message}
            </AppText>
          </Animated.View>
        ) : null}
      </View>

      <View style={styles.resendRow}>
        <AppText variant="caption" muted>
          {t('auth.verify.noCode')}
        </AppText>
        {left > 0 ? (
          <AppText variant="label" muted style={styles.countdown}>
            {t('auth.verify.resendIn', { time: formatSeconds(left) })}
          </AppText>
        ) : (
          <Button
            variant="text"
            label={t('auth.verify.resend')}
            onPress={sendAgain}
            loading={resend.isPending}
          />
        )}
      </View>
      <AppText variant="caption" muted>
        {t('auth.verify.checkSpam')}
      </AppText>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  countdown: { paddingHorizontal: 12 },
});
