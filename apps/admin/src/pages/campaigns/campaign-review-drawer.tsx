import {
  Alert,
  App,
  Button,
  Descriptions,
  Drawer,
  Image,
  Input,
  Modal,
  Popconfirm,
  Space,
  Tag,
  Typography,
} from 'antd';
import { useState } from 'react';
import { errorMessage } from '../../core/api-client';
import { type CampaignAdmin, useApproveCampaign, useRejectCampaign } from './api';
import {
  BUSINESS_CATEGORY_LABELS,
  formatDate,
  formatPeriod,
  STATUS_COLORS,
  STATUS_LABELS,
} from './labels';

/** Kampanyanın bütün bilgileri; onay bekliyorsa Onayla / Reddet (gerekçe zorunlu) */
export function CampaignReviewDrawer({
  campaign,
  onClose,
}: {
  campaign: CampaignAdmin | null;
  onClose: () => void;
}) {
  const { message } = App.useApp();
  const approve = useApproveCampaign();
  const reject = useRejectCampaign();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const pending = campaign?.status === 'PENDING';

  const run = async (action: () => Promise<unknown>, done: string) => {
    try {
      await action();
      message.success(done);
      setRejecting(false);
      setReason('');
      onClose();
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  return (
    <Drawer
      title={campaign?.title}
      open={campaign !== null}
      onClose={onClose}
      size="large"
      destroyOnHidden
      extra={
        pending && campaign ? (
          <Space>
            <Button danger onClick={() => setRejecting(true)}>
              Reddet
            </Button>
            <Popconfirm
              title="Kampanya yayına alınsın mı?"
              description="İşletme sahibine ve (başladıysa) kampanya bildirimi açık öğrencilere bildirim gider."
              okText="Onayla"
              cancelText="Vazgeç"
              onConfirm={() => run(() => approve.mutateAsync(campaign.id), 'Kampanya onaylandı')}
            >
              <Button type="primary" loading={approve.isPending}>
                Onayla
              </Button>
            </Popconfirm>
          </Space>
        ) : null
      }
    >
      {campaign ? (
        <>
          {campaign.status === 'REJECTED' && campaign.rejectReason ? (
            <Alert
              type="error"
              showIcon
              title="Ret gerekçesi"
              description={campaign.rejectReason}
              style={{ marginBottom: 16 }}
            />
          ) : null}
          {campaign.coverUrl ? (
            <Image
              src={campaign.coverUrl}
              alt={campaign.title}
              style={{ borderRadius: 12, marginBottom: 16 }}
            />
          ) : null}
          <Descriptions column={1} size="small" bordered>
            <Descriptions.Item label="Durum">
              <Tag color={STATUS_COLORS[campaign.status]}>{STATUS_LABELS[campaign.status]}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="İşletme">
              {campaign.business.name} · {BUSINESS_CATEGORY_LABELS[campaign.business.category]}
              <br />
              <Typography.Text type="secondary">{campaign.business.address}</Typography.Text>
            </Descriptions.Item>
            <Descriptions.Item label="İndirim">
              <Tag color="purple">{campaign.discountLabel}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Geçerlilik">{formatPeriod(campaign)}</Descriptions.Item>
            <Descriptions.Item label="İndirim kodu">
              {campaign.code ? (
                <Typography.Text code copyable>
                  {campaign.code}
                </Typography.Text>
              ) : (
                'Yok (öğrenci kimliği yeterli)'
              )}
            </Descriptions.Item>
            <Descriptions.Item label="Açan">
              {campaign.createdBy
                ? `${campaign.createdBy.fullName} (${campaign.createdBy.email})`
                : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Onaya gönderildi">
              {formatDate(campaign.submittedAt)}
            </Descriptions.Item>
            {campaign.reviewedAt ? (
              <Descriptions.Item label="Sonuçlandı">
                {formatDate(campaign.reviewedAt)}
              </Descriptions.Item>
            ) : null}
          </Descriptions>

          {campaign.conditions.length > 0 ? (
            <>
              <Typography.Title level={5} style={{ marginTop: 24 }}>
                Koşullar
              </Typography.Title>
              <ul style={{ paddingLeft: 18 }}>
                {campaign.conditions.map((condition) => (
                  <li key={condition}>{condition}</li>
                ))}
              </ul>
            </>
          ) : null}
          {campaign.description ? (
            <>
              <Typography.Title level={5} style={{ marginTop: 24 }}>
                Açıklama
              </Typography.Title>
              <Typography.Paragraph style={{ whiteSpace: 'pre-wrap' }}>
                {campaign.description}
              </Typography.Paragraph>
            </>
          ) : null}

          <Modal
            title="Reddetme gerekçesi"
            open={rejecting}
            okText="Reddet"
            okButtonProps={{ danger: true, disabled: reason.trim().length < 10 }}
            confirmLoading={reject.isPending}
            cancelText="Vazgeç"
            onCancel={() => setRejecting(false)}
            onOk={() =>
              run(
                () => reject.mutateAsync({ id: campaign.id, reason: reason.trim() }),
                'Kampanya reddedildi; işletmeye bildirildi',
              )
            }
          >
            <Typography.Paragraph type="secondary">
              Gerekçe işletme sahibine gönderilir; düzeltip yeniden gönderebilir.
            </Typography.Paragraph>
            <Input.TextArea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              autoSize={{ minRows: 3, maxRows: 6 }}
              showCount
              maxLength={500}
              placeholder="Örn. İndirim oranı ile koşullar birbirini tutmuyor."
            />
          </Modal>
        </>
      ) : null}
    </Drawer>
  );
}
