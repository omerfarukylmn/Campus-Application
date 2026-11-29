import {
  Alert,
  App,
  Badge,
  Button,
  Descriptions,
  Drawer,
  Input,
  Popconfirm,
  Rate,
  Segmented,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd';
import { useState } from 'react';
import { errorMessage } from '../../core/api-client';
import {
  type CommentAdmin,
  type CommentFilters,
  type CommentTargetType,
  type TargetRef,
  useAdminComments,
  useHideComment,
  useRestoreComment,
} from './api';
import { HideModal } from './hide-modal';
import { COMMENT_TARGET_LABELS, formatDate, TAG_LABELS } from './labels';
import { ReportDrawer } from './report-drawer';

const PAGE_SIZE = 20;
type StatusFilter = 'ALL' | 'visible' | 'hidden';

/** Bütün yorumlar (en yeni önce): metin/yazar araması, kaldır ve geri al */
export function CommentsTab() {
  const [filters, setFilters] = useState<CommentFilters>({ page: 1, limit: PAGE_SIZE });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reportsOf, setReportsOf] = useState<TargetRef | null>(null);
  const { data, isFetching, error } = useAdminComments(filters);
  const selected = data?.data.find((c) => c.id === selectedId) ?? null;

  return (
    <>
      <Space wrap style={{ marginBottom: 16 }}>
        <Segmented<StatusFilter>
          value={filters.status ?? 'ALL'}
          onChange={(value) =>
            setFilters((f) => ({ ...f, page: 1, status: value === 'ALL' ? undefined : value }))
          }
          options={[
            { value: 'ALL', label: 'Tümü' },
            { value: 'visible', label: 'Yayında' },
            { value: 'hidden', label: 'Kaldırılan' },
          ]}
        />
        <Select<CommentTargetType | 'ALL'>
          value={filters.targetType ?? 'ALL'}
          style={{ width: 160 }}
          onChange={(value) =>
            setFilters((f) => ({ ...f, page: 1, targetType: value === 'ALL' ? undefined : value }))
          }
          options={[
            { value: 'ALL', label: 'Bütün kayıtlar' },
            ...Object.entries(COMMENT_TARGET_LABELS).map(([value, label]) => ({
              value: value as CommentTargetType,
              label,
            })),
          ]}
        />
        <Input.Search
          allowClear
          placeholder="Yorum metni, yazar adı veya e-posta"
          style={{ width: 300 }}
          onSearch={(search) => setFilters((f) => ({ ...f, page: 1, search: search || undefined }))}
        />
      </Space>

      {error ? (
        <Alert type="error" showIcon title={errorMessage(error)} style={{ marginBottom: 16 }} />
      ) : null}

      <Table<CommentAdmin>
        rowKey="id"
        loading={isFetching}
        dataSource={data?.data ?? []}
        locale={{ emptyText: 'Yorum yok' }}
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
            title: 'Yorum',
            render: (_: unknown, record) => (
              <>
                {record.rating !== null ? (
                  <Rate disabled value={record.rating} style={{ fontSize: 12 }} />
                ) : null}
                <Typography.Paragraph ellipsis={{ rows: 2 }} style={{ marginBottom: 0 }}>
                  {record.body || (
                    <Typography.Text type="secondary">(Yalnızca puan)</Typography.Text>
                  )}
                </Typography.Paragraph>
              </>
            ),
          },
          {
            title: 'Nerede',
            width: 240,
            render: (_: unknown, record) => (
              <>
                <Tag>{COMMENT_TARGET_LABELS[record.targetType]}</Tag>
                <Typography.Text type="secondary">
                  {record.target?.title ?? 'Yayından kalkmış kayıt'}
                </Typography.Text>
              </>
            ),
          },
          {
            title: 'Yazan',
            width: 200,
            render: (_: unknown, record) => (
              <>
                {record.author.fullName}
                <br />
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {record.author.email}
                </Typography.Text>
              </>
            ),
          },
          { title: 'Tarih', dataIndex: 'createdAt', width: 160, render: formatDate },
          {
            title: 'Durum',
            width: 150,
            render: (_: unknown, record) => (
              <Space size={4}>
                {record.hiddenAt ? (
                  <Tag color={record.autoHidden ? 'orange' : 'red'}>
                    {record.autoHidden ? 'Otomatik gizlendi' : 'Kaldırıldı'}
                  </Tag>
                ) : (
                  <Tag color="green">Yayında</Tag>
                )}
                {record.openReportCount > 0 ? (
                  <Badge count={record.openReportCount} title="Açık şikayet" />
                ) : null}
              </Space>
            ),
          },
        ]}
      />

      <CommentDrawer
        comment={selected}
        onClose={() => setSelectedId(null)}
        onShowReports={(id) => setReportsOf({ targetType: 'COMMENT', targetId: id })}
      />
      <ReportDrawer target={reportsOf} onClose={() => setReportsOf(null)} />
    </>
  );
}

function CommentDrawer({
  comment,
  onClose,
  onShowReports,
}: {
  comment: CommentAdmin | null;
  onClose: () => void;
  onShowReports: (id: string) => void;
}) {
  const { message } = App.useApp();
  const hide = useHideComment();
  const restore = useRestoreComment();
  const [hiding, setHiding] = useState(false);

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
    <Drawer
      title="Yorum"
      open={comment !== null}
      onClose={onClose}
      size="large"
      destroyOnHidden
      extra={
        comment ? (
          <Space>
            {comment.openReportCount > 0 ? (
              <Button onClick={() => onShowReports(comment.id)}>
                Şikayetler ({comment.openReportCount})
              </Button>
            ) : null}
            {comment.hiddenAt ? (
              <Popconfirm
                title="Yorum yeniden yayına alınsın mı?"
                okText="Geri al"
                cancelText="Vazgeç"
                onConfirm={() =>
                  run(() => restore.mutateAsync(comment.id), 'Yorum yeniden yayında')
                }
              >
                <Button loading={restore.isPending}>Geri al</Button>
              </Popconfirm>
            ) : null}
            {!comment.hiddenAt || comment.autoHidden ? (
              <Button danger type="primary" onClick={() => setHiding(true)}>
                Kaldır
              </Button>
            ) : null}
          </Space>
        ) : null
      }
    >
      {comment ? (
        <>
          {comment.hiddenAt ? (
            <Alert
              type={comment.autoHidden ? 'warning' : 'error'}
              showIcon
              title={
                comment.autoHidden
                  ? 'Şikayet eşiğini geçtiği için kendiliğinden gizlendi'
                  : `Kaldırıldı (${formatDate(comment.hiddenAt)})`
              }
              description={comment.autoHidden ? undefined : comment.hiddenReason}
              style={{ marginBottom: 16 }}
            />
          ) : null}
          <Typography.Paragraph style={{ whiteSpace: 'pre-wrap', fontSize: 15 }}>
            {comment.body || <Typography.Text type="secondary">(Yalnızca puan)</Typography.Text>}
          </Typography.Paragraph>
          <Descriptions column={1} size="small" bordered>
            <Descriptions.Item label="Puan">
              {comment.rating !== null ? (
                <Rate disabled value={comment.rating} style={{ fontSize: 14 }} />
              ) : (
                '—'
              )}
            </Descriptions.Item>
            <Descriptions.Item label="Etiketler">
              {comment.tags.length > 0
                ? comment.tags.map((tag) => <Tag key={tag}>{TAG_LABELS[tag] ?? tag}</Tag>)
                : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Nerede">
              {COMMENT_TARGET_LABELS[comment.targetType]} ·{' '}
              {comment.target?.title ?? 'Yayından kalkmış kayıt'}
            </Descriptions.Item>
            <Descriptions.Item label="Yazan">
              {comment.author.fullName} ({comment.author.email})
            </Descriptions.Item>
            <Descriptions.Item label="Yazıldı">
              {formatDate(comment.createdAt)}
              {comment.editedAt ? ` · düzenlendi ${formatDate(comment.editedAt)}` : ''}
            </Descriptions.Item>
            <Descriptions.Item label="Faydalı">{comment.helpfulCount}</Descriptions.Item>
            <Descriptions.Item label="Açık şikayet">{comment.openReportCount}</Descriptions.Item>
          </Descriptions>

          <HideModal
            open={hiding}
            loading={hide.isPending}
            onCancel={() => setHiding(false)}
            onConfirm={(reason) =>
              run(() => hide.mutateAsync({ id: comment.id, reason }), 'Yorum kaldırıldı')
            }
          />
        </>
      ) : null}
    </Drawer>
  );
}
