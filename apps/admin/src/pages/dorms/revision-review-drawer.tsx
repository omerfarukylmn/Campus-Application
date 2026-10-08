import { isDormAmenity } from '@kampus/shared';
import {
  Alert,
  App,
  Button,
  Descriptions,
  Drawer,
  Input,
  Modal,
  Popconfirm,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd';
import { type ReactNode, useState } from 'react';
import { errorMessage } from '../../core/api-client';
import {
  type DormRevision,
  type DormSnapshot,
  useApproveDormRevision,
  useRejectDormRevision,
} from './api';
import {
  DORM_AMENITY_LABELS,
  DORM_GENDER_LABELS,
  DORM_TYPE_LABELS,
  formatDate,
  formatPrice,
  REVISION_STATUS_COLORS,
  REVISION_STATUS_LABELS,
} from './labels';

const REASON_MIN = 5;

interface Row {
  key: string;
  label: string;
  current: ReactNode;
  proposed: ReactNode;
  changed: boolean;
}

const empty = <Typography.Text type="secondary">—</Typography.Text>;
const text = (value: string | null) => (value ? value : empty);
const vacancy = (value: boolean | null) => (value === null ? 'Bilinmiyor' : value ? 'Var' : 'Yok');
const amenities = (list: string[]) =>
  list.length > 0 ? (
    <Space size={4} wrap>
      {list.map((a) => (
        <Tag key={a}>{isDormAmenity(a) ? DORM_AMENITY_LABELS[a] : a}</Tag>
      ))}
    </Space>
  ) : (
    empty
  );
const rooms = (list: DormSnapshot['rooms']) =>
  list.length > 0 ? (
    <ul style={{ paddingLeft: 18, margin: 0 }}>
      {list.map((room, i) => (
        <li key={`${room.name}-${i}`}>
          <Typography.Text strong>{room.name}</Typography.Text>
          {[
            room.capacity ? `${room.capacity} kişi` : null,
            room.description || null,
            formatPrice(room.priceKurus),
            room.isAvailable === null ? null : room.isAvailable ? 'Müsait' : 'Dolu',
          ]
            .filter(Boolean)
            .map((part) => ` · ${part}`)
            .join('')}
        </li>
      ))}
    </ul>
  ) : (
    empty
  );
const roomKey = (list: DormSnapshot['rooms']) =>
  JSON.stringify(list.map(({ id: _id, ...room }) => room));

function compare(current: DormSnapshot, proposed: DormSnapshot): Row[] {
  const row = (
    key: string,
    label: string,
    render: (s: DormSnapshot) => ReactNode,
    same: (a: DormSnapshot, b: DormSnapshot) => boolean,
  ): Row => ({
    key,
    label,
    current: render(current),
    proposed: render(proposed),
    changed: !same(current, proposed),
  });
  return [
    row(
      'hasVacancy',
      'Boş yer',
      (s) => vacancy(s.hasVacancy),
      (a, b) => a.hasVacancy === b.hasVacancy,
    ),
    row(
      'rooms',
      'Oda tipleri ve fiyatlar',
      (s) => rooms(s.rooms),
      (a, b) => roomKey(a.rooms) === roomKey(b.rooms),
    ),
    row(
      'priceNote',
      'Fiyat notu',
      (s) => text(s.priceNote),
      (a, b) => a.priceNote === b.priceNote,
    ),
    row(
      'amenities',
      'İmkânlar',
      (s) => amenities(s.amenities),
      (a, b) => [...a.amenities].sort().join() === [...b.amenities].sort().join(),
    ),
    row(
      'description',
      'Açıklama',
      (s) => <span style={{ whiteSpace: 'pre-wrap' }}>{text(s.description)}</span>,
      (a, b) => a.description === b.description,
    ),
    row(
      'phone',
      'Telefon',
      (s) => text(s.phone),
      (a, b) => a.phone === b.phone,
    ),
    row(
      'email',
      'E-posta',
      (s) => text(s.email),
      (a, b) => a.email === b.email,
    ),
    row(
      'website',
      'Web sitesi',
      (s) => text(s.website),
      (a, b) => a.website === b.website,
    ),
    row(
      'photos',
      'Fotoğraflar',
      (s) => (s.photos.length > 0 ? `${s.photos.length} fotoğraf` : empty),
      (a, b) => a.photos.join() === b.photos.join(),
    ),
  ];
}

/** Talebin şu anki bilgilerle karşılaştırması; bekliyorsa Onayla / Reddet (gerekçe zorunlu) */
export function RevisionReviewDrawer({
  revision,
  onClose,
}: {
  revision: DormRevision | null;
  onClose: () => void;
}) {
  const { message } = App.useApp();
  const approve = useApproveDormRevision();
  const reject = useRejectDormRevision();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const pending = revision?.status === 'PENDING';
  const rows = revision ? compare(revision.current, revision.changes) : [];
  const changedCount = rows.filter((r) => r.changed).length;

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
      title={revision ? `${revision.dormName} · güncelleme` : undefined}
      open={revision !== null}
      onClose={onClose}
      size="large"
      destroyOnHidden
      extra={
        pending && revision ? (
          <Space>
            <Button danger onClick={() => setRejecting(true)}>
              Reddet
            </Button>
            <Popconfirm
              title="Güncelleme uygulansın mı?"
              description="Önerilen bilgiler yurdun sayfasına aynen geçer; yetkiliye bildirim gider."
              okText="Onayla"
              cancelText="Vazgeç"
              onConfirm={() => run(() => approve.mutateAsync(revision.id), 'Güncelleme onaylandı')}
            >
              <Button type="primary" loading={approve.isPending}>
                Onayla
              </Button>
            </Popconfirm>
          </Space>
        ) : null
      }
    >
      {revision ? (
        <>
          {revision.status === 'REJECTED' && revision.rejectReason ? (
            <Alert
              type="error"
              showIcon
              title="Ret gerekçesi"
              description={revision.rejectReason}
              style={{ marginBottom: 16 }}
            />
          ) : null}
          <Descriptions column={1} size="small" bordered style={{ marginBottom: 16 }}>
            <Descriptions.Item label="Durum">
              <Tag color={REVISION_STATUS_COLORS[revision.status]}>
                {REVISION_STATUS_LABELS[revision.status]}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Yurt">
              {revision.dormName} · {DORM_TYPE_LABELS[revision.dormType]} ·{' '}
              {DORM_GENDER_LABELS[revision.dormGender]}
            </Descriptions.Item>
            <Descriptions.Item label="Gönderen">
              {revision.author ? `${revision.author.fullName} (${revision.author.email})` : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Gönderildi">
              {formatDate(revision.createdAt)}
            </Descriptions.Item>
            {revision.reviewedAt ? (
              <Descriptions.Item label="Sonuçlandı">
                {formatDate(revision.reviewedAt)}
              </Descriptions.Item>
            ) : null}
          </Descriptions>

          {pending ? (
            <>
              <Typography.Paragraph type="secondary">
                {changedCount > 0
                  ? `${changedCount} bilgi değişiyor (sarı satırlar). Fiyatları yurdun web sitesinden ya da telefonla teyit edebilirsiniz.`
                  : 'Önerilen bilgiler şu ankiyle aynı.'}
              </Typography.Paragraph>
              <Table<Row>
                rowKey="key"
                size="small"
                pagination={false}
                dataSource={rows}
                onRow={(record) => ({
                  style: record.changed ? { background: 'rgba(250, 173, 20, 0.12)' } : undefined,
                })}
                columns={[
                  { title: 'Bilgi', dataIndex: 'label', width: 150 },
                  { title: 'Şu an', dataIndex: 'current' },
                  { title: 'Önerilen', dataIndex: 'proposed' },
                ]}
              />
            </>
          ) : (
            <Descriptions column={1} size="small" bordered title="Gönderilen bilgiler">
              {rows.map((r) => (
                <Descriptions.Item key={r.key} label={r.label}>
                  {r.proposed}
                </Descriptions.Item>
              ))}
            </Descriptions>
          )}

          <Modal
            title="Reddetme gerekçesi"
            open={rejecting}
            okText="Reddet"
            okButtonProps={{ danger: true, disabled: reason.trim().length < REASON_MIN }}
            confirmLoading={reject.isPending}
            cancelText="Vazgeç"
            onCancel={() => setRejecting(false)}
            onOk={() =>
              run(
                () => reject.mutateAsync({ id: revision.id, reason: reason.trim() }),
                'Güncelleme reddedildi; yetkiliye bildirildi',
              )
            }
          >
            <Typography.Paragraph type="secondary">
              Gerekçe yurt yetkilisine gönderilir; düzeltip yeniden gönderebilir.
            </Typography.Paragraph>
            <Input.TextArea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              autoSize={{ minRows: 3, maxRows: 6 }}
              showCount
              maxLength={300}
              placeholder="Örn. Fiyatlar yurdun web sitesindekiyle uyuşmuyor."
            />
          </Modal>
        </>
      ) : null}
    </Drawer>
  );
}
