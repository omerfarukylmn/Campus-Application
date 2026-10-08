import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { AppText, Banner, ErrorState, FormScreen, Skeleton, useSnackbar } from '@/components/ui';
import { useCampaign, useSaveCampaign, useSubmitCampaign } from '@/features/campaigns/api';
import { CampaignForm } from '@/features/campaigns/campaign-form';
import { useTheme } from '@/theme';

/**
 * Kampanyayı düzenle — Sahibi: Üye 5
 * Yalnızca taslak ve reddedilen kampanya düzenlenir; "Onaya gönder" önce kaydeder, sonra gönderir.
 */
export default function EditCampaignScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const snackbar = useSnackbar();
  const { spacing } = useTheme();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const query = useCampaign(id);
  const save = useSaveCampaign();
  const submit = useSubmitCampaign();
  const [saving, setSaving] = useState<'draft' | 'submit' | null>(null);

  if (query.isPending || query.isError) {
    return (
      <FormScreen title={t('campaigns.form.editTitle')}>
        {query.isError ? (
          <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
        ) : (
          <View style={{ gap: spacing.lg, paddingTop: spacing.lg }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} height={48} />
            ))}
          </View>
        )}
      </FormScreen>
    );
  }

  const campaign = query.data;
  if (campaign.status !== 'DRAFT' && campaign.status !== 'REJECTED') {
    return (
      <FormScreen title={t('campaigns.form.editTitle')}>
        <View style={{ paddingTop: spacing.lg, gap: spacing.md }}>
          <Banner
            tone={campaign.status === 'PENDING' ? 'warning' : 'success'}
            message={
              campaign.status === 'PENDING'
                ? t('campaigns.manage.pendingText')
                : t('campaigns.manage.status.APPROVED')
            }
          />
          {campaign.status === 'PENDING' ? null : (
            <AppText muted>{t('campaigns.form.locked')}</AppText>
          )}
        </View>
      </FormScreen>
    );
  }

  return (
    <CampaignForm
      title={t('campaigns.form.editTitle')}
      subtitle={campaign.business.name}
      campaign={campaign}
      saving={saving}
      serverError={save.error?.message ?? submit.error?.message}
      onSave={async (input, send) => {
        setSaving(send ? 'submit' : 'draft');
        try {
          await save.mutateAsync({ id: campaign.id, input });
          if (send) await submit.mutateAsync(campaign.id);
          snackbar.show(t(send ? 'campaigns.manage.submitted' : 'campaigns.manage.saved'));
          router.back();
        } catch {
          // Hata formun üstünde gösterilir (serverError)
        } finally {
          setSaving(null);
        }
      }}
    />
  );
}
