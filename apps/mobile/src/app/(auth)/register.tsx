import { type ClassYear, isStudentEmail, isUniversityEmail, isValidPassword } from '@kampus/shared';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { AppText, Banner, Button, Checkbox, enter, FormScreen, TextField } from '@/components/ui';
import { errorCode, useRegister } from '@/features/auth/api';
import { PasswordField } from '@/features/auth/password-field';
import { PasswordStrength } from '@/features/auth/password-strength';
import { StudentFields } from '@/features/profile/student-fields';
import { fontFamily, useTheme } from '@/theme';

/** Onay kutusunun genişliği; hata yazısı kutunun değil yazının hizasından başlar */
const CHECKBOX_SIZE = 22;

type Field = 'fullName' | 'email' | 'password' | 'department' | 'classYear' | 'kvkk';

/** Sunucudan gelen hata kodu → hatanın gösterileceği alan */
const FIELD_OF: Record<string, Field> = {
  EMAIL_NOT_UNIVERSITY: 'email',
  EMAIL_TAKEN: 'email',
  PASSWORD_WEAK: 'password',
  KVKK_REQUIRED: 'kvkk',
  DEPARTMENT_NOT_FOUND: 'department',
};

/**
 * Kayıt — Sahibi: Üye 2. Başarılı olunca e-posta doğrulama ekranına geçer.
 * Numaralı adres (220260007@) öğrenci, isimli adres (ad.soyad@) personel hesabı açar; personelde
 * sınıf sorulmaz ve bölüm isteğe bağlıdır (seçerse bölümüne duyuru yazabilir).
 */
export default function RegisterScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors, spacing } = useTheme();
  const register = useRegister();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [departmentId, setDepartmentId] = useState<string>();
  const [classYear, setClassYear] = useState<ClassYear>();
  const [kvkk, setKvkk] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [banner, setBanner] = useState<string>();
  const [tries, setTries] = useState(0);
  const staff = isUniversityEmail(email) && !isStudentEmail(email);

  const validate = (): Partial<Record<Field, string>> => {
    const next: Partial<Record<Field, string>> = {};
    if (fullName.trim().split(/\s+/).length < 2) next.fullName = t('auth.errors.fullName');
    if (!isUniversityEmail(email)) next.email = t('auth.errors.emailDomain');
    if (!isValidPassword(password)) next.password = t('auth.errors.passwordRule');
    if (!staff && !departmentId) next.department = t('auth.errors.department');
    if (!staff && !classYear) next.classYear = t('auth.errors.classYear');
    if (!kvkk) next.kvkk = t('auth.errors.kvkk');
    return next;
  };

  const submit = () => {
    const found = validate();
    setErrors(found);
    setBanner(undefined);
    setTries((n) => n + 1);
    if (Object.keys(found).length > 0) return;

    register.mutate(
      {
        fullName: fullName.trim(),
        email,
        password,
        departmentId,
        classYear: staff ? undefined : classYear,
        kvkkAccepted: kvkk,
      },
      {
        onSuccess: (sent) =>
          router.push({
            pathname: '/verify',
            params: { email: sent.email, purpose: 'verify', resendAt: sent.resendAvailableAt },
          }),
        onError: (error) => {
          const field = FIELD_OF[errorCode(error) ?? ''];
          if (field) setErrors({ [field]: error.message });
          else setBanner(error.message);
        },
      },
    );
  };

  const clear = (field: Field) => setErrors((e) => (e[field] ? { ...e, [field]: undefined } : e));

  return (
    <FormScreen
      title={t('auth.register.title')}
      footer={
        <Button
          fullWidth
          label={t('auth.register.submit')}
          onPress={submit}
          loading={register.isPending}
        />
      }
    >
      <AppText muted style={{ marginTop: spacing.sm }}>
        {t('auth.register.intro')}
      </AppText>
      {banner ? <Banner message={banner} /> : null}
      <TextField
        label={t('auth.register.fullName')}
        placeholder={t('auth.register.fullNamePlaceholder')}
        value={fullName}
        onChangeText={(v) => {
          setFullName(v);
          clear('fullName');
        }}
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        error={errors.fullName}
        shakeKey={tries}
      />
      <TextField
        label={t('auth.email')}
        placeholder={t('auth.register.emailPlaceholder')}
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          clear('email');
        }}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        error={errors.email}
        helper={staff ? t('auth.register.staffNotice') : undefined}
        shakeKey={tries}
      />
      <View style={{ gap: spacing.sm }}>
        <PasswordField
          label={t('auth.password')}
          value={password}
          onChangeText={(v) => {
            setPassword(v);
            clear('password');
          }}
          autoComplete="new-password"
          textContentType="newPassword"
          error={errors.password}
          helper={t('auth.passwordRule')}
          shakeKey={tries}
        />
        <PasswordStrength password={password} />
      </View>
      <StudentFields
        departmentId={departmentId}
        classYear={classYear}
        onDepartmentChange={(id) => {
          setDepartmentId(id);
          clear('department');
        }}
        onClassYearChange={(year) => {
          setClassYear(year);
          clear('classYear');
        }}
        departmentError={errors.department}
        classYearError={errors.classYear}
        showClassYear={!staff}
        departmentHelper={staff ? t('auth.register.staffDepartment') : undefined}
      />
      <View>
        <Checkbox
          checked={kvkk}
          error={!!errors.kvkk}
          onChange={(next) => {
            setKvkk(next);
            clear('kvkk');
          }}
        >
          <AppText variant="caption">
            <AppText
              variant="caption"
              accessibilityRole="link"
              style={{ color: colors.primary, fontFamily: fontFamily.semibold }}
              onPress={() => router.push('/legal/kvkk')}
            >
              {t('auth.register.kvkkLink')}
            </AppText>
            {t('auth.register.kvkkRest')}
          </AppText>
        </Checkbox>
        {errors.kvkk ? (
          <Animated.View
            entering={enter.drop()}
            style={{ paddingLeft: CHECKBOX_SIZE + spacing.md }}
          >
            <AppText variant="caption" style={{ color: colors.danger }}>
              {errors.kvkk}
            </AppText>
          </Animated.View>
        ) : null}
      </View>
    </FormScreen>
  );
}
