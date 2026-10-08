import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { AppText, Banner, ErrorState, FormScreen, Skeleton, useSnackbar } from '@/components/ui';
import { useEvent, useSaveEvent } from '@/features/events/api';
import { EventForm } from '@/features/events/event-form';
import { useTheme } from '@/theme';

/**
 * Etkinliği düzenle — Sahibi: Üye 3
 * Yalnızca taslak ve reddedilen etkinlik düzenlenir; onaydaki ve yayındaki için durum gösterilir.
 */
export default function EditEventScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const snackbar = useSnackbar();
  const { spacing } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useEvent(id ?? '');
  const save = useSaveEvent();
  const [saving, setSaving] = useState<'draft' | 'submit' | null>(null);

  if (query.isPending || query.isError) {
    return (
      <FormScreen title={t('events.manage.edit')}>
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

  const event = query.data;
  if (event.status !== 'DRAFT' && event.status !== 'REJECTED') {
    return (
      <FormScreen title={t('events.manage.edit')}>
        <View style={{ paddingTop: spacing.lg, gap: spacing.md }}>
          <Banner
            tone={event.status === 'PENDING' ? 'warning' : 'success'}
            message={t(`events.status.${event.status}`, { count: event.attendeeCount })}
          />
          {event.status === 'PENDING' ? null : <AppText muted>{t('events.manage.locked')}</AppText>}
        </View>
      </FormScreen>
    );
  }

  return (
    <EventForm
      title={t('events.manage.edit')}
      subtitle={t('events.manage.communityRole', { name: event.community.name })}
      event={event}
      saving={saving}
      serverError={save.error?.message}
      onSave={(input, submit) => {
        setSaving(submit ? 'submit' : 'draft');
        save.mutate(
          { id: event.id, input: { ...input, submit } },
          {
            onSuccess: () => {
              snackbar.show(t(submit ? 'events.form.submitted' : 'events.form.saved'));
              router.back();
            },
            onSettled: () => setSaving(null),
          },
        );
      }}
    />
  );
}
