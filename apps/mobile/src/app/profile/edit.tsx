import type { ClassYear, Interest } from '@kampus/shared';
import { AUTH_RULES } from '@kampus/shared';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import {
  Banner,
  Button,
  ErrorState,
  FormScreen,
  Skeleton,
  TextField,
  useSnackbar,
} from '@/components/ui';
import { type Profile, useMyProfile, useUpdateProfile } from '@/features/profile/api';
import { InterestPicker } from '@/features/profile/interest-picker';
import { StudentFields } from '@/features/profile/student-fields';
import { useTheme } from '@/theme';

/**
 * Profili düzenle — Sahibi: Üye 2
 * Avatar ve kapak fotoğrafı değiştirme media modülü (fotoğraf yükleme) hazır olunca eklenecek.
 */
export default function EditProfileScreen() {
  const { t } = useTranslation();
  const profile = useMyProfile();

  if (profile.isPending) {
    return (
      <FormScreen title={t('profile.editTitle')}>
        <Skeleton height={48} />
        <Skeleton height={48} />
        <Skeleton height={120} />
      </FormScreen>
    );
  }
  if (profile.isError) {
    return (
      <FormScreen title={t('profile.editTitle')}>
        <ErrorState message={profile.error.message} onRetry={() => profile.refetch()} />
      </FormScreen>
    );
  }
  return <EditForm profile={profile.data} />;
}

function EditForm({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const router = useRouter();
  const snackbar = useSnackbar();
  const { spacing } = useTheme();
  const update = useUpdateProfile();
  const [fullName, setFullName] = useState(profile.fullName);
  const [departmentId, setDepartmentId] = useState(profile.department?.id);
  const [classYear, setClassYear] = useState(profile.classYear as ClassYear | undefined);
  const [interests, setInterests] = useState(profile.interests as Interest[]);
  const [nameError, setNameError] = useState<string>();

  const save = () => {
    const name = fullName.trim();
    if (name.length < AUTH_RULES.FULL_NAME_MIN_LENGTH || name.split(/\s+/).length < 2) {
      setNameError(t('auth.errors.fullName'));
      return;
    }
    setNameError(undefined);
    update.mutate(
      {
        fullName: name,
        departmentId: departmentId ?? null,
        classYear: classYear ?? null,
        interests,
      },
      {
        onSuccess: () => {
          snackbar.show(t('profile.saved'));
          router.back();
        },
      },
    );
  };

  return (
    <FormScreen
      title={t('profile.editTitle')}
      footer={
        <Button fullWidth label={t('profile.save')} onPress={save} loading={update.isPending} />
      }
    >
      <View style={{ height: spacing.sm }} />
      {update.isError ? <Banner message={update.error.message} /> : null}
      <TextField
        label={t('auth.register.fullName')}
        value={fullName}
        onChangeText={setFullName}
        autoCapitalize="words"
        autoComplete="name"
        error={nameError}
      />
      <StudentFields
        departmentId={departmentId}
        classYear={classYear}
        onDepartmentChange={setDepartmentId}
        onClassYearChange={setClassYear}
      />
      <InterestPicker value={interests} onChange={setInterests} />
    </FormScreen>
  );
}
