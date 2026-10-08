import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { ErrorState, FormScreen, Skeleton, useSnackbar } from '@/components/ui';
import { useListing, useSaveListing } from '@/features/listings/api';
import { ListingForm } from '@/features/listings/listing-form';
import { useTheme } from '@/theme';

/** İlanı düzenle (sahibi) — Sahibi: Üye 7. Tür değiştirilemez. */
export default function EditListingScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const snackbar = useSnackbar();
  const { spacing } = useTheme();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const query = useListing(id);
  const save = useSaveListing();

  if (query.isPending || query.isError) {
    return (
      <FormScreen title={t('listings.form.editTitle')}>
        {query.isError ? (
          <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
        ) : (
          <View style={{ gap: spacing.lg, paddingTop: spacing.lg }}>
            <Skeleton height={88} />
            <Skeleton height={48} />
            <Skeleton height={120} />
          </View>
        )}
      </FormScreen>
    );
  }
  if (!query.data.isMine) {
    return (
      <FormScreen title={t('listings.form.editTitle')}>
        <ErrorState message={t('listings.form.notMine')} />
      </FormScreen>
    );
  }
  return (
    <ListingForm
      initial={query.data}
      saving={save.isPending}
      error={save.error?.message}
      onSubmit={({ kind: _kind, ...input }) =>
        save.mutate(
          { id, input },
          {
            onSuccess: () => {
              snackbar.show(t('listings.form.saved'));
              router.back();
            },
          },
        )
      }
    />
  );
}
