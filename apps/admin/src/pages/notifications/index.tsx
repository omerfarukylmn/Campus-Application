import { SendOutlined } from '@ant-design/icons';
import { formatDateTimeTr } from '@kampus/shared';
import {
  Alert,
  App,
  Button,
  Card,
  Col,
  Form,
  Input,
  Popconfirm,
  Row,
  Select,
  Statistic,
  Table,
  Typography,
} from 'antd';
import { useState } from 'react';
import { errorMessage } from '../../core/api-client';
import {
  type AuditLog,
  type BroadcastInput,
  type BroadcastMeta,
  useBroadcast,
  useBroadcastHistory,
  useNotificationStats,
} from './api';

/** Bildirime dokununca açılacak ekran seçenekleri */
const ROUTES = [
  { value: '', label: 'Yalnızca bildirim kutusu' },
  { value: '/announcements', label: 'Duyurular' },
  { value: '/events', label: 'Etkinlikler' },
  { value: '/menu', label: 'Yemekhane menüsü' },
  { value: '/campaigns', label: 'Kampanyalar' },
  { value: '/map', label: 'Harita' },
];

/**
 * Bildirim gönder — Sahibi: Üye 3
 * Bütün kullanıcılara sistem bildirimi (kullanıcı kapatamaz; dikkatli kullanın) ve geçmiş gönderimler.
 * Duyurular için bu sayfayı değil, Duyurular sayfasındaki "bildirim gönder" seçeneğini kullanın.
 */
export default function NotificationsPage() {
  const { message } = App.useApp();
  const [form] = Form.useForm<BroadcastInput>();
  const [page, setPage] = useState(1);
  const stats = useNotificationStats();
  const history = useBroadcastHistory(page);
  const broadcast = useBroadcast();
  const title = Form.useWatch('title', form);
  const body = Form.useWatch('body', form);

  const send = async () => {
    try {
      const values = await form.validateFields();
      const result = await broadcast.mutateAsync({
        title: values.title.trim(),
        body: values.body.trim(),
        route: values.route || undefined,
      });
      message.success(`${result.recipients} kişiye gönderildi`);
      form.resetFields();
    } catch (e) {
      if (e && typeof e === 'object' && 'errorFields' in e) return;
      message.error(errorMessage(e));
    }
  };

  return (
    <Card>
      <Typography.Title level={3} style={{ marginTop: 0 }}>
        Bildirim gönder
      </Typography.Title>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col xs={24} md={8}>
          <Card size="small">
            <Statistic
              title="Push alabilen telefon"
              value={stats.data?.devices ?? 0}
              loading={stats.isPending}
            />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card size="small">
            <Statistic
              title="Telefonu kayıtlı kullanıcı"
              value={stats.data?.usersWithDevices ?? 0}
              loading={stats.isPending}
            />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card size="small">
            <Statistic
              title="Son 7 günde bildirim"
              value={stats.data?.sentLast7Days ?? 0}
              loading={stats.isPending}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={24}>
        <Col xs={24} lg={14}>
          <Alert
            type="warning"
            showIcon
            style={{ marginBottom: 16 }}
            title="Sistem bildirimi bütün kullanıcılara gider ve kapatılamaz."
            description="Bakım, güvenlik veya acil durumlar için kullanın. Duyurular için Duyurular sayfasındaki bildirim seçeneği yeterli."
          />
          <Form form={form} layout="vertical" initialValues={{ route: '' }}>
            <Form.Item label="Başlık" name="title" rules={[{ required: true, min: 3, max: 80 }]}>
              <Input showCount maxLength={80} />
            </Form.Item>
            <Form.Item label="Metin" name="body" rules={[{ required: true, min: 3, max: 240 }]}>
              <Input.TextArea autoSize={{ minRows: 3, maxRows: 6 }} showCount maxLength={240} />
            </Form.Item>
            <Form.Item label="Dokununca açılacak ekran" name="route">
              <Select options={ROUTES} />
            </Form.Item>
            <Popconfirm
              title="Bütün kullanıcılara gönderilsin mi?"
              description="Gönderilen bildirim geri alınamaz."
              okText="Gönder"
              cancelText="Vazgeç"
              onConfirm={send}
            >
              <Button type="primary" icon={<SendOutlined />} loading={broadcast.isPending}>
                Herkese gönder
              </Button>
            </Popconfirm>
          </Form>
        </Col>
        <Col xs={24} lg={10}>
          <Typography.Text type="secondary">Telefonda görünüşü</Typography.Text>
          <Card size="small" style={{ marginTop: 8 }}>
            <Typography.Text strong>{title || 'Başlık'}</Typography.Text>
            <Typography.Paragraph type="secondary" style={{ margin: 0 }} ellipsis={{ rows: 3 }}>
              {body || 'Bildirim metni burada görünür.'}
            </Typography.Paragraph>
          </Card>
        </Col>
      </Row>

      <Typography.Title level={4}>Geçmiş gönderimler</Typography.Title>
      {history.error ? <Alert type="error" showIcon title={errorMessage(history.error)} /> : null}
      <Table<AuditLog>
        rowKey="id"
        size="small"
        loading={history.isFetching}
        dataSource={history.data?.data ?? []}
        pagination={{
          current: page,
          pageSize: 10,
          total: history.data?.meta.total ?? 0,
          onChange: setPage,
          showSizeChanger: false,
        }}
        columns={[
          {
            title: 'Tarih',
            dataIndex: 'createdAt',
            width: 170,
            render: (iso: string) => formatDateTimeTr(iso),
          },
          {
            title: 'Bildirim',
            render: (_: unknown, log) => {
              const meta = log.meta as BroadcastMeta | null;
              return (
                <>
                  <Typography.Text strong>{meta?.title}</Typography.Text>
                  <br />
                  <Typography.Text type="secondary">{meta?.body}</Typography.Text>
                </>
              );
            },
          },
          {
            title: 'Kişi',
            width: 90,
            render: (_: unknown, log) => (log.meta as BroadcastMeta | null)?.recipients ?? '—',
          },
          {
            title: 'Gönderen',
            width: 180,
            render: (_: unknown, log) => log.actor?.fullName ?? '—',
          },
        ]}
      />
    </Card>
  );
}
