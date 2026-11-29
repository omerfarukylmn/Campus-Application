import { Alert, Badge, Card, Input, Segmented, Space, Table, Tabs, Tag, Typography } from 'antd';
import { useState } from 'react';
import { errorMessage } from '../../core/api-client';
import { usePendingCampaignCount } from '../campaigns/api';
import { CampaignsTable } from '../campaigns/campaigns-table';
import { usePendingDormRevisionCount } from '../dorms/api';
import { RevisionsTable } from '../dorms/revisions-table';
import {
  type ApprovalStatus,
  type EventAdmin,
  type EventFilters,
  useAdminEvents,
  usePendingEventCount,
} from './api';
import { EventReviewDrawer } from './event-review-drawer';
import { formatDate, STATUS_COLORS, STATUS_LABELS } from './labels';

const PAGE_SIZE = 20;
type StatusFilter = ApprovalStatus | 'ALL';

/**
 * Onay kuyruğu — Sahibi: Üye 3
 * Topluluk yöneticilerinin onaya gönderdiği etkinlikler (en eski önce). Satıra tıkla → ayrıntı,
 * Onayla veya gerekçeyle Reddet. Kampanyalar sekmesi campaigns modülünden (Üye 5), yurt
 * güncellemeleri dorms modülünden (Üye 6) gelir.
 */
export default function ApprovalsPage() {
  const pendingCount = usePendingEventCount();
  const pendingCampaigns = usePendingCampaignCount();
  const pendingDorms = usePendingDormRevisionCount();
  return (
    <Card>
      <Typography.Title level={3} style={{ marginTop: 0 }}>
        Onay kuyruğu
      </Typography.Title>
      <Tabs
        destroyOnHidden
        items={[
          {
            key: 'events',
            label: (
              <Space>
                Etkinlikler
                <Badge count={pendingCount.data ?? 0} />
              </Space>
            ),
            children: <EventsQueue />,
          },
          {
            key: 'campaigns',
            label: (
              <Space>
                Kampanyalar
                <Badge count={pendingCampaigns.data ?? 0} />
              </Space>
            ),
            children: <CampaignsTable defaultStatus="PENDING" />,
          },
          {
            key: 'dorms',
            label: (
              <Space>
                Yurt güncellemeleri
                <Badge count={pendingDorms.data ?? 0} />
              </Space>
            ),
            children: <RevisionsTable />,
          },
        ]}
      />
    </Card>
  );
}

function EventsQueue() {
  const [status, setStatus] = useState<StatusFilter>('PENDING');
  const [filters, setFilters] = useState<EventFilters>({ page: 1, limit: PAGE_SIZE });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const query = { ...filters, status: status === 'ALL' ? undefined : status };
  const { data, isFetching, error } = useAdminEvents(query);
  const selected = data?.data.find((e) => e.id === selectedId) ?? null;

  return (
    <>
      <Space wrap style={{ marginBottom: 16 }}>
        <Segmented<StatusFilter>
          value={status}
          onChange={(value) => {
            setStatus(value);
            setFilters((f) => ({ ...f, page: 1 }));
          }}
          options={[
            { value: 'PENDING', label: 'Onay bekleyen' },
            { value: 'APPROVED', label: 'Onaylanan' },
            { value: 'REJECTED', label: 'Reddedilen' },
            { value: 'ALL', label: 'Tümü' },
          ]}
        />
        <Input.Search
          allowClear
          placeholder="Etkinlik, yer veya topluluk ara"
          style={{ width: 280 }}
          onSearch={(search) => setFilters((f) => ({ ...f, page: 1, search: search || undefined }))}
        />
      </Space>

      {error ? (
        <Alert type="error" showIcon title={errorMessage(error)} style={{ marginBottom: 16 }} />
      ) : null}

      <Table<EventAdmin>
        rowKey="id"
        loading={isFetching}
        dataSource={data?.data ?? []}
        locale={{ emptyText: status === 'PENDING' ? 'Onay bekleyen etkinlik yok' : 'Kayıt yok' }}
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
            title: 'Etkinlik',
            render: (_: unknown, record) => (
              <>
                <Typography.Text strong>{record.title}</Typography.Text>
                <br />
                <Typography.Text type="secondary">{record.community.name}</Typography.Text>
              </>
            ),
          },
          { title: 'Tarih', dataIndex: 'startsAt', width: 170, render: formatDate },
          { title: 'Yer', dataIndex: 'location', width: 200, ellipsis: true },
          { title: 'Gönderildi', dataIndex: 'submittedAt', width: 170, render: formatDate },
          {
            title: 'Durum',
            width: 150,
            render: (_: unknown, record) =>
              record.cancelledAt ? (
                <Tag>İptal edildi</Tag>
              ) : (
                <Tag color={STATUS_COLORS[record.status]}>{STATUS_LABELS[record.status]}</Tag>
              ),
          },
        ]}
      />

      <EventReviewDrawer event={selected} onClose={() => setSelectedId(null)} />
    </>
  );
}
