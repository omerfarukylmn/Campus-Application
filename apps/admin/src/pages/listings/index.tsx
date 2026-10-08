import { ExclamationCircleOutlined } from '@ant-design/icons';
import { LISTING_KINDS, LISTING_STATUSES } from '@kampus/shared';
import {
  Alert,
  App,
  Badge,
  Button,
  Card,
  Descriptions,
  Drawer,
  Image,
  Input,
  Popconfirm,
  Segmented,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd';
import { useState } from 'react';
import { errorMessage } from '../../core/api-client';
import { HideModal } from '../moderation/hide-modal';
import {
  type ListingAdmin,
  type ListingFilters,
  type ListingKind,
  type ListingStatus,
  useAdminListings,
  useHideListing,
  useRestoreListing,
} from './api';
import {
  formatContact,
  formatDate,
  formatListingPrice,
  LISTING_KIND_COLORS,
  LISTING_KIND_LABELS,
  LISTING_STATUS_COLORS,
  LISTING_STATUS_LABELS,
  listingDetailTag,
} from './labels';

const PAGE_SIZE = 20;
type StatusFilter = ListingStatus | 'ALL';

/**
 * İlanlar — Sahibi: Üye 7
 * Bütün ilanlar (yeni önce), tür ve durum süzgeci, şikayet sayısı. Satıra tıkla → fotoğraflar,
 * açıklama, iletişim; uygunsuz ilanı gerekçeyle kaldır (sahibine bildirim gider) ya da geri al.
 * Yönetici ve moderatör kullanır.
 */
export default function ListingsPage() {
  const { message } = App.useApp();
  const [filters, setFilters] = useState<ListingFilters>({ page: 1, limit: PAGE_SIZE });
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hiding, setHiding] = useState(false);
  const query = { ...filters, status: status === 'ALL' ? undefined : status };
  const { data, isFetching, error } = useAdminListings(query);
  const hide = useHideListing();
  const restore = useRestoreListing();
  const selected = data?.data.find((l) => l.id === selectedId) ?? null;

  const run = async (action: () => Promise<unknown>, done: string) => {
    try {
      await action();
      message.success(done);
      setHiding(false);
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  return (
    <Card>
      <Typography.Title level={3} style={{ marginTop: 0 }}>
        İlanlar
      </Typography.Title>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input.Search
          allowClear
          placeholder="Başlık, konum veya ilan sahibi"
          style={{ width: 260 }}
          onSearch={(search) => setFilters((f) => ({ ...f, page: 1, search: search || undefined }))}
        />
        <Select<ListingKind | 'ALL'>
          value={filters.kind ?? 'ALL'}
          style={{ width: 150 }}
          onChange={(kind) =>
            setFilters((f) => ({ ...f, page: 1, kind: kind === 'ALL' ? undefined : kind }))
          }
          options={[
            { value: 'ALL', label: 'Bütün türler' },
            ...LISTING_KINDS.map((value) => ({ value, label: LISTING_KIND_LABELS[value] })),
          ]}
        />
        <Segmented<StatusFilter>
          value={status}
          onChange={(value) => {
            setStatus(value);
            setFilters((f) => ({ ...f, page: 1 }));
          }}
          options={[
            { value: 'ALL', label: 'Tümü' },
            ...LISTING_STATUSES.map((value) => ({ value, label: LISTING_STATUS_LABELS[value] })),
          ]}
        />
      </Space>

      {error ? (
        <Alert type="error" showIcon title={errorMessage(error)} style={{ marginBottom: 16 }} />
      ) : null}

      <Table<ListingAdmin>
        rowKey="id"
        loading={isFetching}
        dataSource={data?.data ?? []}
        locale={{ emptyText: 'İlan yok' }}
        scroll={{ x: 920 }}
        onRow={(record) => ({
          onClick: () => setSelectedId(record.id),
          style: { cursor: 'pointer' },
        })}
        pagination={{
          current: filters.page,
          pageSize: PAGE_SIZE,
          total: data?.meta.total ?? 0,
          showSizeChanger: false,
          onChange: (page) => setFilters((f) => ({ ...f, page })),
        }}
        columns={[
          {
            title: 'İlan',
            width: 250,
            render: (_: unknown, record) => (
              <Space align="center">
                {record.coverUrl ? (
                  <Image
                    src={record.coverUrl}
                    alt=""
                    width={48}
                    height={48}
                    style={{ objectFit: 'cover', borderRadius: 8 }}
                    preview={false}
                  />
                ) : null}
                <span>
                  <Typography.Text strong>{record.title}</Typography.Text>
                  <br />
                  <Typography.Text type="secondary">{record.location}</Typography.Text>
                </span>
              </Space>
            ),
          },
          {
            title: 'Tür',
            width: 130,
            render: (_: unknown, record) => (
              <Space size={4} wrap>
                <Tag color={LISTING_KIND_COLORS[record.kind]}>
                  {LISTING_KIND_LABELS[record.kind]}
                </Tag>
                {listingDetailTag(record) ? <Tag>{listingDetailTag(record)}</Tag> : null}
              </Space>
            ),
          },
          {
            title: 'Fiyat',
            width: 150,
            render: (_: unknown, record) => formatListingPrice(record),
          },
          {
            title: 'İlan sahibi',
            width: 140,
            render: (_: unknown, record) => record.owner.fullName,
          },
          { title: 'Yayın', dataIndex: 'publishedAt', width: 140, render: formatDate },
          {
            title: 'Durum',
            width: 110,
            render: (_: unknown, record) => (
              <Space size={4} wrap>
                <Tag color={LISTING_STATUS_COLORS[record.status]}>
                  {LISTING_STATUS_LABELS[record.status]}
                </Tag>
                {record.openReportCount > 0 ? (
                  <Badge count={record.openReportCount} title="Açık şikayet" />
                ) : null}
              </Space>
            ),
          },
        ]}
      />

      <Drawer
        title={selected?.title}
        open={selected !== null}
        onClose={() => setSelectedId(null)}
        size="large"
        destroyOnHidden
        extra={
          selected ? (
            selected.status === 'REMOVED' ? (
              <Popconfirm
                title="İlan yeniden yayına alınsın mı?"
                description="Sahibine bildirim gider."
                okText="Geri al"
                cancelText="Vazgeç"
                onConfirm={() =>
                  run(() => restore.mutateAsync(selected.id), 'İlan yeniden yayında')
                }
              >
                <Button loading={restore.isPending}>Geri al</Button>
              </Popconfirm>
            ) : (
              <Button danger onClick={() => setHiding(true)}>
                Kaldır
              </Button>
            )
          ) : null
        }
      >
        {selected ? (
          <>
            {selected.status === 'REMOVED' ? (
              <Alert
                type={selected.autoHidden ? 'warning' : 'error'}
                showIcon
                icon={<ExclamationCircleOutlined />}
                title={
                  selected.autoHidden
                    ? 'Şikayet eşiğini geçtiği için kendiliğinden gizlendi; karar bekliyor'
                    : 'Kaldırıldı'
                }
                description={selected.hiddenReason}
                style={{ marginBottom: 16 }}
              />
            ) : null}
            {selected.openReportCount > 0 ? (
              <Alert
                type="warning"
                showIcon
                title={`${selected.openReportCount} açık şikayet`}
                description="Şikayet nedenleri Moderasyon → Şikayetler'de."
                style={{ marginBottom: 16 }}
              />
            ) : null}
            {selected.photos.length > 0 ? (
              <Image.PreviewGroup>
                <Space wrap style={{ marginBottom: 16 }}>
                  {selected.photos.map((url) => (
                    <Image
                      key={url}
                      src={url}
                      alt=""
                      width={120}
                      height={120}
                      style={{ objectFit: 'cover', borderRadius: 12 }}
                    />
                  ))}
                </Space>
              </Image.PreviewGroup>
            ) : null}
            <Descriptions column={1} size="small" bordered>
              <Descriptions.Item label="Durum">
                <Tag color={LISTING_STATUS_COLORS[selected.status]}>
                  {LISTING_STATUS_LABELS[selected.status]}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Tür">
                {LISTING_KIND_LABELS[selected.kind]}
                {listingDetailTag(selected) ? ` · ${listingDetailTag(selected)}` : ''}
              </Descriptions.Item>
              <Descriptions.Item label="Fiyat">{formatListingPrice(selected)}</Descriptions.Item>
              <Descriptions.Item label="Konum">{selected.location}</Descriptions.Item>
              <Descriptions.Item label="İlan sahibi">
                {selected.owner.fullName} ({selected.owner.email})
              </Descriptions.Item>
              <Descriptions.Item label="İletişim">{formatContact(selected)}</Descriptions.Item>
              <Descriptions.Item label="Görüntülenme">{selected.viewCount}</Descriptions.Item>
              <Descriptions.Item label="Yayın">
                {formatDate(selected.publishedAt)}
              </Descriptions.Item>
              <Descriptions.Item label="Son gün">
                {formatDate(selected.expiresAt)}
              </Descriptions.Item>
              {selected.closedAt ? (
                <Descriptions.Item label="Kapandı">
                  {formatDate(selected.closedAt)}
                </Descriptions.Item>
              ) : null}
            </Descriptions>
            {selected.description ? (
              <>
                <Typography.Title level={5} style={{ marginTop: 24 }}>
                  Açıklama
                </Typography.Title>
                <Typography.Paragraph style={{ whiteSpace: 'pre-wrap' }}>
                  {selected.description}
                </Typography.Paragraph>
              </>
            ) : null}
          </>
        ) : null}
      </Drawer>

      <HideModal
        open={hiding}
        loading={hide.isPending}
        onCancel={() => setHiding(false)}
        onConfirm={(reason) => {
          if (!selected) return;
          void run(
            () => hide.mutateAsync({ id: selected.id, reason }),
            'İlan kaldırıldı; sahibine bildirildi',
          );
        }}
      />
    </Card>
  );
}
