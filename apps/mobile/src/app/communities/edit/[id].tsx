import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import {
  AppText,
  Banner,
  Button,
  ErrorState,
  FormScreen,
  Skeleton,
  TextField,
  useSnackbar,
} from '@/components/ui';
import { type Community, useCommunity, useUpdateCommunityInfo } from '@/features/communities/api';
import { useTheme } from '@/theme';

/** Topluluk bilgilerini düzenle (yönetici) — Sahibi: Üye 3. Ad ve kategori panelden değişir. */
export default function EditCommunityScreen() {
  const { t } = useTranslation();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { spacing } = useTheme();
  const query = useCommunity(id);

  if (query.isPending || query.isError) {
    return (
      <FormScreen title={t('communities.manage.editTitle')}>
        {query.isError ? (
          <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
        ) : (
          <View style={{ gap: spacing.lg, paddingTop: spacing.lg }}>
            <Skeleton height={120} />
            <Skeleton height={48} />
            <Skeleton height={48} />
          </View>
        )}
      </FormScreen>
    );
  }
  return <EditForm community={query.data} />;
}

function EditForm({ community }: { community: Community }) {
  const { t } = useTranslation();
  const router = useRouter();
  const snackbar = useSnackbar();
  const { spacing } = useTheme();
  const save = useUpdateCommunityInfo(community.id);
  const [description, setDescription] = useState(community.description);
  const [instagram, setInstagram] = useState(community.instagram ?? '');
  const [email, setEmail] = useState(community.contactEmail ?? '');
  const [errors, setErrors] = useState<{
    description?: string;
    instagram?: string;
    email?: string;
  }>({});

  const submit = () => {
    const handle = instagram.trim().replace(/^@/, '');
    const next = {
      description:
        description.trim().length < 20 ? t('communities.manage.errors.description') : undefined,
      instagram:
        handle && !/^[a-zA-Z0-9._]{1,30}$/.test(handle)
          ? t('communities.manage.errors.instagram')
          : undefined,
      email:
        email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
          ? t('communities.manage.errors.email')
          : undefined,
    };
    setErrors(next);
    if (next.description || next.instagram || next.email) return;
    save.mutate(
      {
        description: description.trim(),
        instagram: handle || null,
        contactEmail: email.trim() || null,
      },
      {
        onSuccess: () => {
          snackbar.show(t('communities.manage.saved'));
          router.back();
        },
      },
    );
  };

  return (
    <FormScreen
      title={t('communities.manage.editTitle')}
      footer={
        <Button
          fullWidth
          label={t('communities.manage.save')}
          loading={save.isPending}
          onPress={submit}
        />
      }
    >
      <View style={{ gap: spacing.lg, paddingTop: spacing.md }}>
        <AppText variant="heading">{community.name}</AppText>
        <AppText variant="caption" muted>
          {t('communities.manage.nameNote')}
        </AppText>
        {save.isError ? <Banner message={save.error.message} /> : null}
        <TextField
          label={t('communities.manage.description')}
          value={description}
          onChangeText={setDescription}
          error={errors.description}
          multiline
          maxLength={1000}
        />
        <TextField
          label={t('communities.manage.instagram')}
          helper={t('communities.manage.instagramHint')}
          autoCapitalize="none"
          autoCorrect={false}
          value={instagram}
          onChangeText={setInstagram}
          error={errors.instagram}
        />
        <TextField
          label={t('communities.manage.email')}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          error={errors.email}
        />
      </View>
    </FormScreen>
  );
}
