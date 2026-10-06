import { formatPriceKurus } from '@kampus/shared';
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
import { type EventAdmin, useApproveEvent, useRejectEvent } from './api';
import {
  EVENT_CATEGORY_LABELS,
  formatDate,
  formatSpan,
  STATUS_COLORS,
  STATUS_LABELS,
} from './labels';

/** Etkinliğin bütün bilgileri; onay bekliyorsa Onayla / Reddet (gerekçe zorunlu) */
export function EventReviewDrawer({
  event,
  onClose,
}: {
  event: EventAdmin | null;
  onClose: () => void;
}) {
  const { message } = App.useApp();
  const approve = useApproveEvent();
  const reject = useRejectEvent();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const pending = event?.status === 'PENDING';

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
      title={event?.title}
      open={event !== null}
      onClose={onClose}
      size="large"
      destroyOnHidden
      extra={
        pending && event ? (
          <Space>
            <Button danger onClick={() => setRejecting(true)}>
              Reddet
            </Button>
            <Popconfirm
              title="Etkinlik yayına alınsın mı?"
              description="Topluluğu takip edenlere bildirim gider."
              okText="Onayla"
              cancelText="Vazgeç"
              onConfirm={() => run(() => approve.mutateAsync(event.id), 'Etkinlik onaylandı')}
            >
              <Button type="primary" loading={approve.isPending}>
                Onayla
              </Button>
            </Popconfirm>
          </Space>
        ) : null
      }
    >
      {event ? (
        <>
          {event.status === 'REJECTED' && event.rejectReason ? (
            <Alert
              type="error"
              showIcon
              title="Ret gerekçesi"
              description={event.rejectReason}
              style={{ marginBottom: 16 }}
            />
          ) : null}
          {event.cancelledAt ? (
            <Alert
              type="warning"
              showIcon
              title={`İptal edildi (${formatDate(event.cancelledAt)})`}
              description={event.cancelReason}
              style={{ marginBottom: 16 }}
            />
          ) : null}
          {event.coverUrl ? (
            <Image
              src={event.coverUrl}
              alt={event.title}
              style={{ borderRadius: 12, marginBottom: 16 }}
            />
          ) : null}
          <Descriptions column={1} size="small" bordered>
            <Descriptions.Item label="Durum">
              <Tag color={STATUS_COLORS[event.status]}>{STATUS_LABELS[event.status]}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Topluluk">{event.community.name}</Descriptions.Item>
            <Descriptions.Item label="Kategori">
              {EVENT_CATEGORY_LABELS[event.category]}
            </Descriptions.Item>
            <Descriptions.Item label="Zaman">
              {formatSpan(event.startsAt, event.endsAt)}
            </Descriptions.Item>
            <Descriptions.Item label="Yer">{event.location}</Descriptions.Item>
            <Descriptions.Item label="Kontenjan">
              {event.capacity ? `${event.attendeeCount} / ${event.capacity}` : 'Sınırsız'}
            </Descriptions.Item>
            <Descriptions.Item label="Ücret">
              {event.priceKurus ? formatPriceKurus(event.priceKurus) : 'Ücretsiz'}
            </Descriptions.Item>
            <Descriptions.Item label="Açan">
              {event.createdBy ? `${event.createdBy.fullName} (${event.createdBy.email})` : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Onaya gönderildi">
              {formatDate(event.submittedAt)}
            </Descriptions.Item>
            {event.reviewedAt ? (
              <Descriptions.Item label="Sonuçlandı">
                {formatDate(event.reviewedAt)}
              </Descriptions.Item>
            ) : null}
          </Descriptions>
          <Typography.Title level={5} style={{ marginTop: 24 }}>
            Açıklama
          </Typography.Title>
          <Typography.Paragraph style={{ whiteSpace: 'pre-wrap' }}>
            {event.description}
          </Typography.Paragraph>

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
                () => reject.mutateAsync({ id: event.id, reason: reason.trim() }),
                'Etkinlik reddedildi; topluluğa bildirildi',
              )
            }
          >
            <Typography.Paragraph type="secondary">
              Gerekçe topluluk yöneticisine gönderilir; düzeltip yeniden gönderebilir.
            </Typography.Paragraph>
            <Input.TextArea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              autoSize={{ minRows: 3, maxRows: 6 }}
              showCount
              maxLength={500}
              placeholder="Örn. Salon rezervasyon belgesi eksik."
            />
          </Modal>
        </>
      ) : null}
    </Drawer>
  );
}
