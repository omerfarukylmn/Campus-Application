import { useRouter } from 'expo-router';
import { AlertTriangle, Ban, Pencil, Send, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Banner, Button, Dialog, ListGroup, ListRow, useSnackbar } from '@/components/ui';
import { useTheme } from '@/theme';
import { type CampaignDetail, useDeleteCampaign, useEndCampaign, useSubmitCampaign } from './api';
import { STAGE_TONE, stageOf } from './status';

/**
 * Kampanya detayında yalnızca işletme sahibine görünen bölüm: durum, ret gerekçesi,
 * düzenle, onaya gönder, bitir, sil. Sahibi: Üye 5
 */
export function CampaignManagePanel({ campaign }: { campaign: CampaignDetail }) {
  const { t } = useTranslation();
  const router = useRouter();
  const snackbar = useSnackbar();
  const { spacing } = useTheme();
  const submit = useSubmitCampaign();
  const end = useEndCampaign();
  const remove = useDeleteCampaign();
  const [dialog, setDialog] = useState<'end' | 'delete' | null>(null);
  // Ekran açıldığı an; her çizimde saat okunmasın (React Compiler saflık kuralı)
  const [openedAt] = useState(Date.now);
  const stage = stageOf(campaign, openedAt);
  const editable = campaign.status === 'DRAFT' || campaign.status === 'REJECTED';
  const live = stage === 'APPROVED' || stage === 'UPCOMING';
  // Onay bekleyen kampanyada yapılacak iş yok (düzenleme ve silme kapalı)
  const hasActions = campaign.status !== 'PENDING';
  const fail = (error: Error) => snackbar.show(error.message);

  const message =
    campaign.status === 'PENDING'
      ? t('campaigns.manage.pendingText')
      : campaign.status === 'DRAFT'
        ? t('campaigns.manage.draftText')
        : t(`campaigns.manage.status.${stage}`);

  return (
    <View style={{ gap: spacing.md }}>
      {campaign.status === 'REJECTED' && campaign.rejectReason ? (
        <Banner
          tone="danger"
          icon={AlertTriangle}
          message={t('campaigns.manage.rejectedText', { reason: campaign.rejectReason })}
        />
      ) : (
        <Banner tone={STAGE_TONE[stage]} message={message} />
      )}
      {hasActions ? (
        <ListGroup>
          {editable ? (
            <ListRow
              icon={Pencil}
              title={t('campaigns.manage.edit')}
              onPress={() =>
                router.push({ pathname: '/campaigns/edit/[id]', params: { id: campaign.id } })
              }
            />
          ) : null}
          {editable ? (
            <ListRow
              icon={Send}
              title={
                campaign.status === 'REJECTED'
                  ? t('campaigns.manage.resubmit')
                  : t('campaigns.manage.submit')
              }
              onPress={() =>
                submit.mutate(campaign.id, {
                  onSuccess: () => snackbar.show(t('campaigns.manage.submitted')),
                  onError: fail,
                })
              }
            />
          ) : null}
          {live ? (
            <ListRow
              icon={Ban}
              tone="danger"
              title={t('campaigns.manage.end')}
              onPress={() => setDialog('end')}
            />
          ) : null}
          {!live && campaign.status !== 'PENDING' ? (
            <ListRow
              icon={Trash2}
              tone="danger"
              title={t('campaigns.manage.delete')}
              onPress={() => setDialog('delete')}
            />
          ) : null}
        </ListGroup>
      ) : null}

      <Dialog
        visible={dialog !== null}
        onClose={() => setDialog(null)}
        icon={dialog === 'end' ? Ban : Trash2}
        tone="danger"
        title={t(dialog === 'end' ? 'campaigns.manage.endTitle' : 'campaigns.manage.deleteTitle')}
        description={t(
          dialog === 'end' ? 'campaigns.manage.endText' : 'campaigns.manage.deleteText',
        )}
        actions={
          <>
            <Button
              fullWidth
              variant="tonal"
              label={t('campaigns.manage.keep')}
              onPress={() => setDialog(null)}
            />
            <Button
              fullWidth
              variant="danger"
              label={t(dialog === 'end' ? 'campaigns.manage.end' : 'campaigns.manage.delete')}
              loading={end.isPending || remove.isPending}
              onPress={() =>
                dialog === 'end'
                  ? end.mutate(campaign.id, {
                      onSuccess: () => {
                        setDialog(null);
                        snackbar.show(t('campaigns.manage.ended'));
                      },
                      onError: fail,
                    })
                  : remove.mutate(campaign.id, {
                      onSuccess: () => {
                        setDialog(null);
                        snackbar.show(t('campaigns.manage.deleted'));
                        router.back();
                      },
                      onError: fail,
                    })
              }
            />
          </>
        }
      />
    </View>
  );
}
