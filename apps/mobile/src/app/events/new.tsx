import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSnackbar } from '@/components/ui';
import { useCommunity } from '@/features/communities/api';
import { useSaveEvent } from '@/features/events/api';
import { EventForm } from '@/features/events/event-form';

/** Etkinlik oluştur (topluluk yöneticisi) — Sahibi: Üye 3. Kaydedince etkinliğin sayfası açılır. */
export default function NewEventScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const snackbar = useSnackbar();
  const { communityId } = useLocalSearchParams<{ communityId: string }>();
  const community = useCommunity(communityId ?? '');
  const save = useSaveEvent();
  const [saving, setSaving] = useState<'draft' | 'submit' | null>(null);

  return (
    <EventForm
      title={t('events.manage.new')}
      subtitle={t('events.manage.communityRole', { name: community.data?.name ?? '…' })}
      saving={saving}
      serverError={save.error?.message}
      onSave={(input, submit) => {
        setSaving(submit ? 'submit' : 'draft');
        save.mutate(
          { input: { ...input, communityId: communityId ?? '', submit } },
          {
            onSuccess: (event) => {
              snackbar.show(t(submit ? 'events.form.submitted' : 'events.form.saved'));
              router.replace({ pathname: '/events/[id]', params: { id: event.id } });
            },
            onSettled: () => setSaving(null),
          },
        );
      }}
    />
  );
}
