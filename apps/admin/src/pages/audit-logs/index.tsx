import { Alert, Card, Select, Space, Table, Tag, Typography } from 'antd';
import { useState } from 'react';
import { errorMessage } from '../../core/api-client';
import { formatDate } from '../users/labels';
import { type AuditFilters, type AuditLog, useAuditLogs } from './api';
import { AUDIT_ACTION_LABELS, AUDIT_TARGET_LABELS, auditActionLabel } from './labels';

const PAGE_SIZE = 30;

/** İşlem kayıtları — Sahibi: Üye 2. Kim neyi ne zaman onayladı, sildi veya değiştirdi. */
export default function AuditLogsPage() {
  const [filters, setFilters] = useState<AuditFilters>({ page: 1, limit: PAGE_SIZE });
  const { data, isFetching, error } = useAuditLogs(filters);

  return (
    <Card>
      <Typography.Title level={3} style={{ marginTop: 0 }}>
        İşlem kayıtları
      </Typography.Title>
      <Space wrap style={{ marginBottom: 16 }}>
        <Select
          allowClear
          showSearch
          optionFilterProp="label"
          placeholder="İşlem"
          style={{ width: 300 }}
          options={Object.entries(AUDIT_ACTION_LABELS).map(([value, label]) => ({ value, label }))}
          onChange={(action?: string) => setFilters((f) => ({ ...f, page: 1, action }))}
        />
        <Select
          allowClear
          placeholder="Hedef türü"
          style={{ width: 200 }}
          options={Object.entries(AUDIT_TARGET_LABELS).map(([value, label]) => ({ value, label }))}
          onChange={(targetType?: string) => setFilters((f) => ({ ...f, page: 1, targetType }))}
        />
      </Space>
      {error ? (
        <Alert type="error" showIcon title={errorMessage(error)} style={{ marginBottom: 16 }} />
      ) : null}
      <Table<AuditLog>
        rowKey="id"
        size="small"
        loading={isFetching}
        dataSource={data?.data ?? []}
        pagination={{
          current: filters.page,
          pageSize: PAGE_SIZE,
          total: data?.meta.total ?? 0,
          showSizeChanger: false,
          onChange: (page) => setFilters((f) => ({ ...f, page })),
        }}
        expandable={{
          rowExpandable: (log) => log.meta !== null,
          expandedRowRender: (log) => (
            <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
              {JSON.stringify(log.meta, null, 2)}
            </pre>
          ),
        }}
        columns={[
          { title: 'Zaman', dataIndex: 'createdAt', width: 170, render: formatDate },
          {
            title: 'İşlem',
            dataIndex: 'action',
            render: (action: string) => <Tag title={action}>{auditActionLabel(action)}</Tag>,
          },
          {
            title: 'Hedef',
            render: (_: unknown, log) => (
              <Typography.Text type="secondary" copyable={{ text: log.targetId }}>
                {AUDIT_TARGET_LABELS[log.targetType] ?? log.targetType} · {log.targetId.slice(0, 8)}
              </Typography.Text>
            ),
          },
          {
            title: 'Yapan',
            render: (_: unknown, log) =>
              log.actor?.fullName ?? <Typography.Text type="secondary">Sistem</Typography.Text>,
          },
        ]}
      />
    </Card>
  );
}
