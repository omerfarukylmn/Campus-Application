import { Alert, Segmented, Space, Table, Tag, Typography } from 'antd';
import { useState } from 'react';
import { errorMessage } from '../../core/api-client';
import { type DormRevision, type RevisionStatus, useDormRevisions } from './api';
import {
  DORM_GENDER_LABELS,
  DORM_TYPE_LABELS,
  formatDate,
  REVISION_STATUS_COLORS,
  REVISION_STATUS_LABELS,
} from './labels';
import { RevisionReviewDrawer } from './revision-review-drawer';

const PAGE_SIZE = 20;

/**
 * Yurt yetkililerinin güncelleme talepleri (bekleyenler en eski önce). Satıra tıkla → şu anki
 * bilgilerle karşılaştırma, Onayla veya gerekçeyle Reddet. Onay kuyruğunda ve Yurtlar sayfasında.
 */
export function RevisionsTable() {
  const [status, setStatus] = useState<RevisionStatus>('PENDING');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { data, isFetching, error } = useDormRevisions({ status, page, limit: PAGE_SIZE });
  const selected = data?.data.find((r) => r.id === selectedId) ?? null;

  return (
    <>
      <Space wrap style={{ marginBottom: 16 }}>
        <Segmented<RevisionStatus>
          value={status}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
          options={[
            { value: 'PENDING', label: 'Onay bekleyen' },
            { value: 'APPROVED', label: 'Onaylanan' },
            { value: 'REJECTED', label: 'Reddedilen' },
          ]}
        />
      </Space>

      {error ? (
        <Alert type="error" showIcon title={errorMessage(error)} style={{ marginBottom: 16 }} />
      ) : null}

      <Table<DormRevision>
        rowKey="id"
        loading={isFetching}
        dataSource={data?.data ?? []}
        locale={{ emptyText: status === 'PENDING' ? 'Onay bekleyen güncelleme yok' : 'Kayıt yok' }}
        onRow={(record) => ({
          onClick: () => setSelectedId(record.id),
          style: { cursor: 'pointer' },
        })}
        pagination={{
          current: page,
          pageSize: PAGE_SIZE,
          total: data?.meta.total ?? 0,
          showSizeChanger: false,
          onChange: setPage,
        }}
        columns={[
          {
            title: 'Yurt',
            render: (_: unknown, record) => (
              <>
                <Typography.Text strong>{record.dormName}</Typography.Text>
                <br />
                <Typography.Text type="secondary">
                  {DORM_TYPE_LABELS[record.dormType]} · {DORM_GENDER_LABELS[record.dormGender]}
                </Typography.Text>
              </>
            ),
          },
          {
            title: 'Gönderen',
            width: 220,
            render: (_: unknown, record) => record.author?.fullName ?? '—',
          },
          { title: 'Gönderildi', dataIndex: 'createdAt', width: 170, render: formatDate },
          {
            title: 'Durum',
            width: 140,
            render: (_: unknown, record) => (
              <Tag color={REVISION_STATUS_COLORS[record.status]}>
                {REVISION_STATUS_LABELS[record.status]}
              </Tag>
            ),
          },
        ]}
      />

      <RevisionReviewDrawer revision={selected} onClose={() => setSelectedId(null)} />
    </>
  );
}
