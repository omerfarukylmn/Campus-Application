import { Alert, Input, Segmented, Select, Space, Table, Tag, Typography } from 'antd';
import { useState } from 'react';
import { errorMessage } from '../../core/api-client';
import {
  type ApprovalStatus,
  type CampaignAdmin,
  type CampaignFilters,
  useAdminCampaigns,
  useBusinessOptions,
} from './api';
import { CampaignReviewDrawer } from './campaign-review-drawer';
import { formatDate, formatPeriod, liveState, STATUS_COLORS, STATUS_LABELS } from './labels';

const PAGE_SIZE = 20;
type StatusFilter = ApprovalStatus | 'ALL';

/**
 * Kampanya listesi: Onay kuyruğu → Kampanyalar sekmesinde "Onay bekleyen" ile, İşletmeler ve
 * kampanyalar sayfasında "Tümü" ile açılır. Satıra tıkla → ayrıntı, Onayla / Reddet.
 * İşletme süzgeci yalnızca admin içindir (moderatör işletme listesini göremez).
 */
export function CampaignsTable({
  defaultStatus,
  businessFilter = false,
}: {
  defaultStatus: StatusFilter;
  businessFilter?: boolean;
}) {
  const [status, setStatus] = useState<StatusFilter>(defaultStatus);
  const [filters, setFilters] = useState<CampaignFilters>({ page: 1, limit: PAGE_SIZE });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [openedAt] = useState(Date.now);
  const query = { ...filters, status: status === 'ALL' ? undefined : status };
  const { data, isFetching, error } = useAdminCampaigns(query);
  const businesses = useBusinessOptions(businessFilter);
  const selected = data?.data.find((c) => c.id === selectedId) ?? null;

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
            { value: 'DRAFT', label: 'Taslak' },
            { value: 'ALL', label: 'Tümü' },
          ]}
        />
        {businessFilter ? (
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="İşletme"
            style={{ width: 220 }}
            options={businesses.data ?? []}
            loading={businesses.isFetching}
            value={filters.businessId}
            onChange={(businessId?: string) => setFilters((f) => ({ ...f, page: 1, businessId }))}
          />
        ) : null}
        <Input.Search
          allowClear
          placeholder="Kampanya veya işletme ara"
          style={{ width: 260 }}
          onSearch={(search) => setFilters((f) => ({ ...f, page: 1, search: search || undefined }))}
        />
      </Space>

      {error ? (
        <Alert type="error" showIcon title={errorMessage(error)} style={{ marginBottom: 16 }} />
      ) : null}

      <Table<CampaignAdmin>
        rowKey="id"
        loading={isFetching}
        dataSource={data?.data ?? []}
        locale={{ emptyText: status === 'PENDING' ? 'Onay bekleyen kampanya yok' : 'Kayıt yok' }}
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
            title: 'Kampanya',
            render: (_: unknown, record) => (
              <>
                <Typography.Text strong>{record.title}</Typography.Text>
                <br />
                <Typography.Text type="secondary">{record.business.name}</Typography.Text>
              </>
            ),
          },
          {
            title: 'İndirim',
            dataIndex: 'discountLabel',
            width: 110,
            render: (label: string) => <Tag color="purple">{label}</Tag>,
          },
          {
            title: 'Geçerlilik',
            width: 220,
            render: (_: unknown, record) => formatPeriod(record),
          },
          { title: 'Gönderildi', dataIndex: 'submittedAt', width: 170, render: formatDate },
          {
            title: 'Durum',
            width: 170,
            render: (_: unknown, record) => {
              const live = liveState(record, openedAt);
              return (
                <Space size={4} wrap>
                  <Tag color={STATUS_COLORS[record.status]}>{STATUS_LABELS[record.status]}</Tag>
                  {live ? <Tag>{live}</Tag> : null}
                </Space>
              );
            },
          },
        ]}
      />

      <CampaignReviewDrawer campaign={selected} onClose={() => setSelectedId(null)} />
    </>
  );
}
