import { CAMPAIGN_RULES, formatTrPhoneInput, normalizeTrPhone } from '@kampus/shared';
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
import { type Business, useBusiness, useUpdateBusiness } from '@/features/campaigns/api';
import { useTheme } from '@/theme';

/** İşletme bilgilerini düzenle (sahibi) — Sahibi: Üye 5. Ad ve tür panelden değişir. */
export default function EditBusinessScreen() {
  const { t } = useTranslation();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { spacing } = useTheme();
  const query = useBusiness(id);

  if (query.isPending || query.isError) {
    return (
      <FormScreen title={t('campaigns.infoForm.title')}>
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
  return <EditForm business={query.data} />;
}

function EditForm({ business }: { business: Business }) {
  const { t } = useTranslation();
  const router = useRouter();
  const snackbar = useSnackbar();
  const { spacing } = useTheme();
  const save = useUpdateBusiness(business.id);
  const [description, setDescription] = useState(business.description);
  const [address, setAddress] = useState(business.address);
  // Yazarken maske: yalnızca rakam; 0424 237 00 00, 0532 418 27 64 ya da 444 12 34
  const [phone, setPhone] = useState(formatTrPhoneInput(business.phone ?? ''));
  const [hours, setHours] = useState(business.openingHours ?? '');
  const [errors, setErrors] = useState<{ address?: string; phone?: string }>({});

  const submit = () => {
    const next = {
      address: address.trim().length < 3 ? t('campaigns.infoForm.errors.address') : undefined,
      phone:
        phone.trim() && !normalizeTrPhone(phone) ? t('campaigns.infoForm.errors.phone') : undefined,
    };
    setErrors(next);
    if (next.address || next.phone) return;
    save.mutate(
      {
        description: description.trim(),
        address: address.trim(),
        phone: phone.trim() || null,
        openingHours: hours.trim() || null,
      },
      {
        onSuccess: () => {
          snackbar.show(t('campaigns.manage.infoSaved'));
          router.back();
        },
      },
    );
  };

  return (
    <FormScreen
      title={t('campaigns.infoForm.title')}
      footer={
        <Button
          fullWidth
          label={t('campaigns.infoForm.save')}
          loading={save.isPending}
          onPress={submit}
        />
      }
    >
      <View style={{ gap: spacing.lg, paddingTop: spacing.md }}>
        <AppText variant="heading">{business.name}</AppText>
        <AppText variant="caption" muted>
          {t('campaigns.infoForm.nameNote')}
        </AppText>
        {save.isError ? <Banner message={save.error.message} /> : null}
        <TextField
          label={t('campaigns.infoForm.description')}
          value={description}
          onChangeText={setDescription}
          multiline
          maxLength={CAMPAIGN_RULES.BUSINESS_DESCRIPTION_MAX}
        />
        <TextField
          label={t('campaigns.infoForm.address')}
          value={address}
          onChangeText={setAddress}
          error={errors.address}
          maxLength={160}
        />
        <TextField
          label={t('campaigns.infoForm.phone')}
          keyboardType="phone-pad"
          placeholder={t('campaigns.infoForm.phonePlaceholder')}
          value={phone}
          onChangeText={(text) => setPhone(formatTrPhoneInput(text))}
          error={errors.phone}
          maxLength={20}
        />
        <TextField
          label={t('campaigns.infoForm.openingHours')}
          placeholder={t('campaigns.infoForm.openingHoursPlaceholder')}
          value={hours}
          onChangeText={setHours}
          maxLength={40}
        />
      </View>
    </FormScreen>
  );
}
