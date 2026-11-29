import { useRouter } from 'expo-router';
import { AlertTriangle, Ban, Pencil, Trash2, Users } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import {
  Banner,
  Button,
  Dialog,
  ListGroup,
  ListRow,
  TextField,
  type Tone,
  useSnackbar,
} from '@/components/ui';
import { useTheme } from '@/theme';
import { type ApprovalStatus, type EventDetail, useCancelEvent, useDeleteEvent } from './api';

const STATUS_TONE: Record<ApprovalStatus, Tone> = {
  DRAFT: 'neutral',
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
};

/**
 * Etkinlik detayında yalnızca topluluk yöneticisine görünen bölüm: durum, ret gerekçesi,
 * düzenle, katılımcılar, iptal et, sil.
 */
export function ManagePanel({ event }: { event: EventDetail }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { spacing } = useTheme();
  const [dialog, setDialog] = useState<'cancel' | 'delete' | null>(null);
  // Ekran açıldığı an; her çizimde saat okunmasın (React Compiler saflık kuralı)
  const [openedAt] = useState(Date.now);
  const ended = Date.parse(event.endsAt) <= openedAt;
  const editable = event.status === 'DRAFT' || event.status === 'REJECTED';
  const live = event.status === 'APPROVED' && !event.cancelledAt && !ended;

  return (
    <View style={{ gap: spacing.md }}>
      {event.cancelledAt ? null : (
        <Banner
          tone={STATUS_TONE[event.status]}
          message={t(`events.status.${event.status}`, { count: event.attendeeCount })}
        />
      )}
      {event.status === 'REJECTED' && event.rejectReason ? (
        <Banner
          tone="danger"
          icon={AlertTriangle}
          message={`${t('events.rejectReason')}: ${event.rejectReason}`}
        />
      ) : null}
      <ListGroup>
        {editable ? (
          <ListRow
            icon={Pencil}
            title={t('events.manage.edit')}
            onPress={() => router.push({ pathname: '/events/edit/[id]', params: { id: event.id } })}
          />
        ) : null}
        {event.status === 'APPROVED' ? (
          <ListRow
            icon={Users}
            title={t('events.manage.attendees')}
            subtitle={
              event.capacity
                ? t('events.manage.attendeesCount', {
                    count: event.attendeeCount,
                    capacity: event.capacity,
                  })
                : t('events.manage.attendeesCountNoLimit', { count: event.attendeeCount })
            }
            onPress={() =>
              router.push({ pathname: '/events/attendees/[id]', params: { id: event.id } })
            }
          />
        ) : null}
        {live ? (
          <ListRow
            icon={Ban}
            tone="danger"
            title={t('events.manage.cancel')}
            onPress={() => setDialog('cancel')}
          />
        ) : null}
        {event.status !== 'APPROVED' ? (
          <ListRow
            icon={Trash2}
            tone="danger"
            title={t('events.manage.delete')}
            onPress={() => setDialog('delete')}
          />
        ) : null}
      </ListGroup>

      <CancelDialog event={event} visible={dialog === 'cancel'} onClose={() => setDialog(null)} />
      <DeleteDialog event={event} visible={dialog === 'delete'} onClose={() => setDialog(null)} />
    </View>
  );
}

function CancelDialog({
  event,
  visible,
  onClose,
}: {
  event: EventDetail;
  visible: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const snackbar = useSnackbar();
  const cancel = useCancelEvent(event.id);
  const [reason, setReason] = useState('');
  return (
    <Dialog
      visible={visible}
      onClose={onClose}
      icon={Ban}
      tone="danger"
      title={t('events.manage.cancelTitle')}
      description={cancel.isError ? cancel.error.message : t('events.manage.cancelText')}
      actions={
        <>
          <Button fullWidth variant="tonal" label={t('events.keep')} onPress={onClose} />
          <Button
            fullWidth
            variant="danger"
            label={t('events.manage.cancel')}
            disabled={reason.trim().length < 10}
            loading={cancel.isPending}
            onPress={() =>
              cancel.mutate(reason.trim(), {
                onSuccess: () => {
                  onClose();
                  snackbar.show(t('events.manage.cancelled'));
                },
              })
            }
          />
        </>
      }
    >
      <TextField
        label={t('events.manage.cancelReason')}
        helper={t('events.manage.cancelReasonHint')}
        value={reason}
        onChangeText={setReason}
        multiline
        maxLength={500}
      />
    </Dialog>
  );
}

function DeleteDialog({
  event,
  visible,
  onClose,
}: {
  event: EventDetail;
  visible: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const snackbar = useSnackbar();
  const remove = useDeleteEvent(event.id);
  return (
    <Dialog
      visible={visible}
      onClose={onClose}
      icon={Trash2}
      tone="danger"
      title={t('events.manage.deleteTitle')}
      description={remove.isError ? remove.error.message : t('events.manage.deleteText')}
      actions={
        <>
          <Button fullWidth variant="tonal" label={t('events.keep')} onPress={onClose} />
          <Button
            fullWidth
            variant="danger"
            label={t('events.manage.delete')}
            loading={remove.isPending}
            onPress={() =>
              remove.mutate(undefined, {
                onSuccess: () => {
                  onClose();
                  snackbar.show(t('events.manage.deleted'));
                  router.back();
                },
              })
            }
          />
        </>
      }
    />
  );
}
