import { Alert, Segmented, Select, Space, Table, Tag, Typography } from 'antd';
import { useState } from 'react';
import { errorMessage } from '../../core/api-client';
import {
  type ReportFilters,
  type ReportGroup,
  type ReportStatus,
  type ReportTargetType,
  type TargetRef,
  useReportQueue,
} from './api';
import {
  formatDate,
  REASON_COLORS,
  REASON_LABELS,
  REPORT_TARGET_LABELS,
  STATE_COLORS,
  STATE_LABELS,
} from './labels';
import { ReportDrawer } from './report-drawer';

const PAGE_SIZE = 20;

/** Şikayet kuyruğu: içerik başına bir satır; açık olanlar en eskiden başlar */
export function ReportsTab() {
  const [filters, setFilters] = useState<ReportFilters>({
    page: 1,
    limit: PAGE_SIZE,
    status: 'OPEN',
  });
  const [selected, setSelected] = useState<TargetRef | null>(null);
  const { data, isFetching, error } = useReportQueue(filters);

  return (
    <>
      <Space wrap style={{ marginBottom: 16 }}>
        <Segmented<ReportStatus>
          value={filters.status}
          onChange={(status) => setFilters((f) => ({ ...f, status, page: 1 }))}
          options={[
            { value: 'OPEN', label: 'İnceleme bekleyen' },
            { value: 'ACTIONED', label: 'Kaldırılan' },
            { value: 'DISMISSED', label: 'Sorun yok' },
          ]}
        />
        <Select<ReportTargetType | 'ALL'>
          value={filters.targetType ?? 'ALL'}
          style={{ width: 160 }}
          onChange={(value) =>
            setFilters((f) => ({ ...f, page: 1, targetType: value === 'ALL' ? undefined : value }))
          }
          options={[
            { value: 'ALL', label: 'Bütün içerikler' },
            ...Object.entries(REPORT_TARGET_LABELS).map(([value, label]) => ({
              value: value as ReportTargetType,
              label,
            })),
          ]}
        />
      </Space>

      {error ? (
        <Alert type="error" showIcon title={errorMessage(error)} style={{ marginBottom: 16 }} />
      ) : null}

      <Table<ReportGroup>
        rowKey={(record) => `${record.targetType}:${record.targetId}`}
        loading={isFetching}
        dataSource={data?.data ?? []}
        locale={{
          emptyText: filters.status === 'OPEN' ? 'İnceleme bekleyen şikayet yok' : 'Kayıt yok',
        }}
        onRow={(record) => ({
          onClick: () => setSelected({ targetType: record.targetType, targetId: record.targetId }),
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
            title: 'İçerik',
            render: (_: unknown, record) =>
              record.preview ? (
                <>
                  <Typography.Paragraph ellipsis={{ rows: 2 }} style={{ marginBottom: 4 }}>
                    {record.preview.body || '(Yalnızca puan)'}
                  </Typography.Paragraph>
                  <Typography.Text type="secondary">
                    {REPORT_TARGET_LABELS[record.targetType]} · {record.preview.title} ·{' '}
                    {record.preview.authorName ?? '—'}
                  </Typography.Text>
                </>
              ) : (
                <Typography.Text type="secondary">İçerik bulunamadı</Typography.Text>
              ),
          },
          {
            title: 'Şikayet',
            width: 260,
            render: (_: unknown, record) => (
              <Space wrap size={[4, 4]}>
                <Typography.Text strong>{record.reportCount}</Typography.Text>
                {record.reasons.map((r) => (
                  <Tag key={r.reason} color={REASON_COLORS[r.reason]}>
                    {REASON_LABELS[r.reason]}
                    {r.count > 1 ? ` ×${r.count}` : ''}
                  </Tag>
                ))}
              </Space>
            ),
          },
          { title: 'İlk şikayet', dataIndex: 'firstReportedAt', width: 160, render: formatDate },
          { title: 'Son şikayet', dataIndex: 'lastReportedAt', width: 160, render: formatDate },
          {
            title: 'İçerik durumu',
            width: 130,
            render: (_: unknown, record) =>
              record.preview ? (
                <Tag color={STATE_COLORS[record.preview.state]}>
                  {record.preview.autoHidden
                    ? 'Otomatik gizlendi'
                    : STATE_LABELS[record.preview.state]}
                </Tag>
              ) : null,
          },
        ]}
      />

      <ReportDrawer target={selected} onClose={() => setSelected(null)} />
    </>
  );
}
