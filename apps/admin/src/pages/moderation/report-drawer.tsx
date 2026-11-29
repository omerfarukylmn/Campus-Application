import {
  Alert,
  App,
  Button,
  Card,
  Descriptions,
  Drawer,
  Empty,
  Input,
  Modal,
  Popconfirm,
  Rate,
  Skeleton,
  Space,
  Tag,
  Typography,
} from 'antd';
import { useState } from 'react';
import { errorMessage } from '../../core/api-client';
import {
  type ReportDetail,
  type TargetRef,
  useDismissReports,
  useHideTarget,
  useReportDetail,
  useRestoreTarget,
} from './api';
import { HideModal } from './hide-modal';
import {
  formatDate,
  REASON_COLORS,
  REASON_LABELS,
  REPORT_STATUS_COLORS,
  REPORT_STATUS_LABELS,
  REPORT_TARGET_LABELS,
  STATE_COLORS,
  STATE_LABELS,
} from './labels';

/**
 * Şikayet edilen içerik ve ona gelen bütün şikayetler. Eylemler: İçeriği kaldır (gerekçeli),
 * Sorun yok (açık şikayetleri kapatır), Geri al (kaldırılanı yayına alır).
 * Şikayet edenlerin kimliği gösterilmez.
 */
export function ReportDrawer({
  target,
  onClose,
}: {
  target: TargetRef | null;
  onClose: () => void;
}) {
  const { message } = App.useApp();
  const { data, isPending, error } = useReportDetail(target);
  const hide = useHideTarget();
  const dismiss = useDismissReports();
  const restore = useRestoreTarget();
  const [hiding, setHiding] = useState(false);
  const [dismissing, setDismissing] = useState(false);
  const [note, setNote] = useState('');

  const run = async (action: () => Promise<unknown>, done: string) => {
    try {
      await action();
      message.success(done);
      setHiding(false);
      setDismissing(false);
      setNote('');
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  const state = data?.preview?.state;
  const canHide =
    target && (state === 'VISIBLE' || (state === 'HIDDEN' && data?.preview?.autoHidden));

  return (
    <Drawer
      title={target ? `${REPORT_TARGET_LABELS[target.targetType]} şikayeti` : ''}
      open={target !== null}
      onClose={onClose}
      size="large"
      destroyOnHidden
      extra={
        target && data ? (
          <Space>
            {state === 'HIDDEN' ? (
              <Popconfirm
                title="İçerik yeniden yayına alınsın mı?"
                description="Bu içeriğe ait şikayetler “sorun yok” olarak kapanır."
                okText="Geri al"
                cancelText="Vazgeç"
                onConfirm={() => run(() => restore.mutateAsync(target), 'İçerik yeniden yayında')}
              >
                <Button loading={restore.isPending}>Geri al</Button>
              </Popconfirm>
            ) : null}
            {data.openCount > 0 ? (
              <Button onClick={() => setDismissing(true)}>Sorun yok</Button>
            ) : null}
            {canHide ? (
              <Button danger type="primary" onClick={() => setHiding(true)}>
                İçeriği kaldır
              </Button>
            ) : null}
          </Space>
        ) : null
      }
    >
      {error ? <Alert type="error" showIcon title={errorMessage(error)} /> : null}
      {isPending && target ? <Skeleton active /> : null}
      {data ? <DetailBody detail={data} /> : null}

      {target ? (
        <>
          <HideModal
            open={hiding}
            loading={hide.isPending}
            onCancel={() => setHiding(false)}
            onConfirm={(reason) =>
              run(() => hide.mutateAsync({ ref: target, reason }), 'İçerik kaldırıldı')
            }
          />
          <Modal
            title="Sorun yok"
            open={dismissing}
            okText="Şikayetleri kapat"
            confirmLoading={dismiss.isPending}
            cancelText="Vazgeç"
            onCancel={() => setDismissing(false)}
            onOk={() =>
              run(
                () => dismiss.mutateAsync({ ref: target, note: note.trim() || undefined }),
                'Şikayetler kapatıldı',
              )
            }
          >
            <Typography.Paragraph type="secondary">
              İçerik kurallara aykırı değilse açık şikayetler kapanır ve şikayet edenlere
              bildirilir. Şikayet eşiğiyle gizlenen içerik yeniden yayına çıkar.
            </Typography.Paragraph>
            <Input.TextArea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              autoSize={{ minRows: 2, maxRows: 4 }}
              maxLength={300}
              placeholder="İç not (isteğe bağlı, yalnızca panelde görünür)"
            />
          </Modal>
        </>
      ) : null}
    </Drawer>
  );
}

function DetailBody({ detail }: { detail: ReportDetail }) {
  const preview = detail.preview;
  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      {preview ? (
        <Card size="small">
          {preview.state === 'HIDDEN' ? (
            <Alert
              type={preview.autoHidden ? 'warning' : 'error'}
              showIcon
              title={
                preview.autoHidden
                  ? 'Şikayet eşiğini geçtiği için kendiliğinden gizlendi; karar bekliyor'
                  : 'Moderatör kaldırdı'
              }
              description={preview.autoHidden ? undefined : preview.hiddenReason}
              style={{ marginBottom: 12 }}
            />
          ) : null}
          <Typography.Paragraph style={{ whiteSpace: 'pre-wrap', fontSize: 15 }}>
            {preview.body || <Typography.Text type="secondary">(Yalnızca puan)</Typography.Text>}
          </Typography.Paragraph>
          <Descriptions column={1} size="small">
            <Descriptions.Item label="Nerede">{preview.title}</Descriptions.Item>
            <Descriptions.Item label="Yazan">{preview.authorName ?? '—'}</Descriptions.Item>
            {preview.rating !== null ? (
              <Descriptions.Item label="Puan">
                <Rate disabled value={preview.rating} style={{ fontSize: 14 }} />
              </Descriptions.Item>
            ) : null}
            <Descriptions.Item label="Yazıldı">{formatDate(preview.createdAt)}</Descriptions.Item>
            <Descriptions.Item label="Durum">
              <Tag color={STATE_COLORS[preview.state]}>{STATE_LABELS[preview.state]}</Tag>
            </Descriptions.Item>
          </Descriptions>
        </Card>
      ) : (
        <Alert type="warning" showIcon title="İçerik artık bulunamıyor" />
      )}

      <div>
        <Typography.Title level={5}>
          Şikayetler ({detail.reports.length}
          {detail.openCount > 0 ? ` · ${detail.openCount} açık` : ''})
        </Typography.Title>
        {detail.reports.length === 0 ? (
          <Empty description="Şikayet yok" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        ) : (
          <Space orientation="vertical" style={{ width: '100%' }}>
            {detail.reports.map((report) => (
              <Card key={report.id} size="small">
                <Space wrap>
                  <Tag color={REASON_COLORS[report.reason]}>{REASON_LABELS[report.reason]}</Tag>
                  <Tag color={REPORT_STATUS_COLORS[report.status]}>
                    {REPORT_STATUS_LABELS[report.status]}
                  </Tag>
                  <Typography.Text type="secondary">{formatDate(report.createdAt)}</Typography.Text>
                </Space>
                {report.note ? (
                  <Typography.Paragraph style={{ margin: '8px 0 0' }}>
                    “{report.note}”
                  </Typography.Paragraph>
                ) : null}
                {report.resolution ? (
                  <Typography.Paragraph type="secondary" style={{ margin: '8px 0 0' }}>
                    Karar ({formatDate(report.resolvedAt)}): {report.resolution}
                  </Typography.Paragraph>
                ) : null}
              </Card>
            ))}
          </Space>
        )}
      </div>
    </Space>
  );
}
