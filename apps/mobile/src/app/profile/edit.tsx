import type { ClassYear, Interest } from '@kampus/shared';
import { AUTH_RULES, Role } from '@kampus/shared';
import { useRouter } from 'expo-router';
import { Camera, ImageIcon } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import {
  AppText,
  Avatar,
  Banner,
  Button,
  ErrorState,
  FormScreen,
  ListGroup,
  ListRow,
  Photo,
  Skeleton,
  TextField,
  useSnackbar,
} from '@/components/ui';
import { useAuth } from '@/core/auth/use-auth';
import { type Profile, useMyProfile, useUpdateProfile } from '@/features/profile/api';
import { InterestPicker } from '@/features/profile/interest-picker';
import { useProfilePhoto } from '@/features/profile/profile-photo';
import { StudentFields } from '@/features/profile/student-fields';
import { useTheme } from '@/theme';

/**
 * Profili düzenle — Sahibi: Üye 2
 * Profil ve kapak fotoğrafı seçilince hemen kaydedilir; ad, bölüm, sınıf ve ilgi alanları "Kaydet" ile.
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
  const { colors, spacing, radius } = useTheme();
  const update = useUpdateProfile();
  const photos = useProfilePhoto();
  const [fullName, setFullName] = useState(profile.fullName);
  const [departmentId, setDepartmentId] = useState(profile.department?.id);
  const [classYear, setClassYear] = useState(profile.classYear as ClassYear | undefined);
  const [interests, setInterests] = useState(profile.interests as Interest[]);
  const [nameError, setNameError] = useState<string>();
  // Personelde (öğrenci rolü yok) sınıf sorulmaz
  const student = useAuth().hasRole(Role.STUDENT);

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
        classYear: student ? (classYear ?? null) : null,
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
      <View style={{ gap: spacing.sm }}>
        <AppText variant="label">{t('profile.photo.section')}</AppText>
        <ListGroup>
          <ListRow
            icon={Camera}
            title={t('profile.photo.avatarTitle')}
            subtitle={t(profile.avatarUrl ? 'profile.photo.has' : 'profile.photo.none')}
            trailing={
              photos.busy === 'avatar' ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <Avatar name={profile.fullName} uri={profile.avatarUrl} size={40} />
              )
            }
            onPress={() => photos.open('avatar')}
          />
          <ListRow
            icon={ImageIcon}
            title={t('profile.photo.coverTitle')}
            subtitle={t(profile.coverUrl ? 'profile.photo.has' : 'profile.photo.none')}
            trailing={
              photos.busy === 'cover' ? (
                <ActivityIndicator color={colors.primary} />
              ) : profile.coverUrl ? (
                <Photo uri={profile.coverUrl} radius={radius.sm} style={styles.coverThumb} />
              ) : undefined
            }
            onPress={() => photos.open('cover')}
          />
        </ListGroup>
        <AppText variant="caption" muted>
          {t('profile.photo.sectionHint')}
        </AppText>
      </View>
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
        showClassYear={student}
        departmentHelper={student ? undefined : t('auth.register.staffDepartment')}
      />
      <InterestPicker value={interests} onChange={setInterests} />
      {photos.element}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  coverThumb: { width: 72, height: 24 },
});
