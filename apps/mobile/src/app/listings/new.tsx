import { LISTING_KINDS, type ListingKind } from '@kampus/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSnackbar } from '@/components/ui';
import { useSaveListing } from '@/features/listings/api';
import { ListingForm } from '@/features/listings/listing-form';

/** İlan ver — Sahibi: Üye 7 · Tasarım: Ads.tsx → AdForm. ?kind=ROOMMATE ile tür seçili açılır. */
export default function NewListingScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const snackbar = useSnackbar();
  const params = useLocalSearchParams<{ kind?: string }>();
  const save = useSaveListing();
  const initialKind = (LISTING_KINDS as readonly string[]).includes(params.kind ?? '')
    ? (params.kind as ListingKind)
    : 'ITEM';

  return (
    <ListingForm
      initialKind={initialKind}
      saving={save.isPending}
      error={save.error?.message}
      onSubmit={(input) =>
        save.mutate(
          { input },
          {
            onSuccess: (listing) => {
              snackbar.show(t('listings.form.published'));
              router.replace({ pathname: '/listings/[id]', params: { id: listing.id } });
            },
          },
        )
      }
    />
  );
}
