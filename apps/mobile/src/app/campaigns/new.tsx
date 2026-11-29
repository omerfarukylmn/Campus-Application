import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSnackbar } from '@/components/ui';
import { useBusiness, useSaveCampaign } from '@/features/campaigns/api';
import { CampaignForm } from '@/features/campaigns/campaign-form';

/** Kampanya oluştur (işletme sahibi) — Sahibi: Üye 5. Kaydedince kampanyanın sayfası açılır. */
export default function NewCampaignScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const snackbar = useSnackbar();
  const { businessId = '' } = useLocalSearchParams<{ businessId: string }>();
  const business = useBusiness(businessId);
  const save = useSaveCampaign();
  const [saving, setSaving] = useState<'draft' | 'submit' | null>(null);

  return (
    <CampaignForm
      title={t('campaigns.form.newTitle')}
      subtitle={business.data?.name ?? '…'}
      saving={saving}
      serverError={save.error?.message}
      onSave={(input, submit) => {
        setSaving(submit ? 'submit' : 'draft');
        save.mutate(
          { input: { ...input, businessId, submit } },
          {
            onSuccess: (campaign) => {
              snackbar.show(t(submit ? 'campaigns.manage.submitted' : 'campaigns.manage.saved'));
              router.replace({ pathname: '/campaigns/[id]', params: { id: campaign.id } });
            },
            onSettled: () => setSaving(null),
          },
        );
      }}
    />
  );
}
