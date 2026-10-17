import { BellOutlined, PlusOutlined, PushpinFilled, PushpinOutlined } from '@ant-design/icons';
import {
  Alert,
  App,
  Button,
  Card,
  Drawer,
  Flex,
  Form,
  Input,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
  theme,
} from 'antd';
import { useState } from 'react';
import { errorMessage } from '../../core/api-client';
import { FeedsCard } from './feeds-card';
import {
  type Announcement,
  type AnnouncementCategory,
  type AnnouncementFilters,
  type AnnouncementStatus,
  useAdminAnnouncements,
  useDeleteAnnouncement,
  usePinAnnouncement,
  useSaveAnnouncement,
} from './api';
import {
  AnnouncementForm,
  type AnnouncementFormValues,
  initialValues,
  toInput,
} from './announcement-form';
import {
  CATEGORY_COLORS,
  CATEGORY_LABELS,
  formatDate,
  STATUS_COLORS,
  STATUS_LABELS,
} from './labels';

const PAGE_SIZE = 20;

/**
 * Duyurular — Sahibi: Üye 1
 * Arama ve süzgeçli tablo → satıra tıkla → çekmecede düzenle. Zamanlanmış duyuru vakti gelince
 * kendiliğinden yayına girer; "bildirim gönder" seçiliyse o an herkese bildirim gider.
 */
export default function AnnouncementsPage() {
  const { message } = App.useApp();
  const { token } = theme.useToken();
  const [filters, setFilters] = useState<AnnouncementFilters>({ page: 1, limit: PAGE_SIZE });
  const [editing, setEditing] = useState<Announcement | 'new' | null>(null);
  const [form] = Form.useForm<AnnouncementFormValues>();
  const { data, isFetching, error } = useAdminAnnouncements(filters);
  const save = useSaveAnnouncement();
  const remove = useDeleteAnnouncement();
  const pin = usePinAnnouncement();
  const current = editing === 'new' ? null : editing;

  const togglePin = async (announcement: Announcement) => {
    try {
      await pin.mutateAsync({ id: announcement.id, isPinned: !announcement.isPinned });
      message.success(
        announcement.isPinned ? 'Sabitleme kaldırıldı' : 'Duyuru listenin başına sabitlendi',
      );
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  const open = (announcement: Announcement | 'new') => {
    setEditing(announcement);
    // Önce temizle: bir önceki duyurunun alanları (ör. yayın zamanı) yenisine taşınmasın
    form.resetFields();
    form.setFieldsValue(initialValues(announcement === 'new' ? null : announcement));
  };

  const onSubmit = async (values: AnnouncementFormValues) => {
    try {
      const saved = await save.mutateAsync({ id: current?.id, input: toInput(values) });
      message.success(
        saved.notifiedAt && !current?.notifiedAt
          ? 'Duyuru yayımlandı ve bildirim gönderildi'
          : `Duyuru kaydedildi (${STATUS_LABELS[saved.status].toLocaleLowerCase('tr')})`,
      );
      setEditing(null);
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  const onDelete = async (id: string) => {
    try {
      await remove.mutateAsync(id);
      message.success('Duyuru yayından kaldırıldı');
      setEditing(null);
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  return (
    <Flex vertical gap={16}>
      <Card>
        <Space style={{ width: '100%', justifyContent: 'space-between', marginBottom: 16 }}>
          <Typography.Title level={3} style={{ margin: 0 }}>
            Duyurular
          </Typography.Title>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => open('new')}>
            Yeni duyuru
          </Button>
        </Space>

        <Space wrap style={{ marginBottom: 16 }}>
          <Input.Search
            allowClear
            placeholder="Başlık, birim veya metinde ara"
            style={{ width: 300 }}
            onSearch={(search) =>
              setFilters((f) => ({ ...f, page: 1, search: search || undefined }))
            }
          />
          <Select<AnnouncementCategory>
            allowClear
            placeholder="Kategori"
            style={{ width: 160 }}
            options={Object.entries(CATEGORY_LABELS).map(([value, label]) => ({
              value: value as AnnouncementCategory,
              label,
            }))}
            onChange={(category) => setFilters((f) => ({ ...f, page: 1, category }))}
          />
          <Select<AnnouncementStatus>
            allowClear
            placeholder="Durum"
            style={{ width: 160 }}
            options={Object.entries(STATUS_LABELS).map(([value, label]) => ({
              value: value as AnnouncementStatus,
              label,
            }))}
            onChange={(status) => setFilters((f) => ({ ...f, page: 1, status }))}
          />
        </Space>

        {error ? (
          <Alert type="error" showIcon title={errorMessage(error)} style={{ marginBottom: 16 }} />
        ) : null}

        <Table<Announcement>
          rowKey="id"
          loading={isFetching}
          dataSource={data?.data ?? []}
          onRow={(record) => ({ onClick: () => open(record), style: { cursor: 'pointer' } })}
          pagination={{
            current: filters.page,
            pageSize: PAGE_SIZE,
            total: data?.meta.total ?? 0,
            showSizeChanger: false,
            onChange: (page) => setFilters((f) => ({ ...f, page })),
          }}
          columns={[
            {
              title: 'Başlık',
              dataIndex: 'title',
              render: (title: string, record) => (
                <Space>
                  {record.isPinned ? (
                    <Tooltip title="Sabitlendi">
                      <PushpinFilled style={{ color: token.colorPrimary }} />
                    </Tooltip>
                  ) : null}
                  <span>{title}</span>
                </Space>
              ),
            },
            {
              title: 'Kategori',
              dataIndex: 'category',
              width: 120,
              render: (category: AnnouncementCategory) => (
                <Tag color={CATEGORY_COLORS[category]}>{CATEGORY_LABELS[category]}</Tag>
              ),
            },
            {
              title: 'Birim',
              dataIndex: 'unit',
              width: 220,
              ellipsis: true,
              // Personelin bölüm duyurusu: yalnızca o bölümün öğrencileri görür; yazan kişi altta
              render: (unit: string, record) =>
                record.department ? (
                  <Space orientation="vertical" size={0}>
                    <Space size={4}>
                      <span>{unit}</span>
                      <Tooltip title="Yalnızca bu bölümün öğrencileri görür; bildirim de onlara gider">
                        <Tag color="cyan">Bölüm</Tag>
                      </Tooltip>
                    </Space>
                    {record.author ? (
                      <span style={{ color: token.colorTextSecondary, fontSize: 12 }}>
                        Yazan: {record.author.fullName}
                      </span>
                    ) : null}
                  </Space>
                ) : (
                  unit
                ),
            },
            {
              title: 'Durum',
              dataIndex: 'status',
              width: 150,
              render: (status: AnnouncementStatus, record) => (
                <Space size={4}>
                  <Tag color={STATUS_COLORS[status]}>{STATUS_LABELS[status]}</Tag>
                  {record.notifiedAt ? (
                    <Tooltip title={`Bildirim gönderildi: ${formatDate(record.notifiedAt)}`}>
                      <BellOutlined />
                    </Tooltip>
                  ) : null}
                </Space>
              ),
            },
            { title: 'Yayın', dataIndex: 'publishedAt', width: 170, render: formatDate },
            {
              title: 'Sabitleme',
              key: 'pin',
              width: 170,
              render: (_, record) => (
                <Button
                  size="small"
                  icon={record.isPinned ? <PushpinFilled /> : <PushpinOutlined />}
                  loading={pin.isPending && pin.variables?.id === record.id}
                  onClick={(event) => {
                    event.stopPropagation();
                    void togglePin(record);
                  }}
                >
                  {record.isPinned ? 'Sabitlemeyi kaldır' : 'Sabitle'}
                </Button>
              ),
            },
          ]}
        />

        <Drawer
          title={current ? 'Duyuruyu düzenle' : 'Yeni duyuru'}
          open={editing !== null}
          onClose={() => setEditing(null)}
          size="large"
          destroyOnHidden
          extra={
            <Space>
              {current ? (
                <Popconfirm
                  title="Duyuru yayından kaldırılsın mı?"
                  description="Uygulamada görünmez; gönderilmiş bildirimler geri alınamaz."
                  okText="Kaldır"
                  cancelText="Vazgeç"
                  onConfirm={() => onDelete(current.id)}
                >
                  <Button danger loading={remove.isPending}>
                    Kaldır
                  </Button>
                </Popconfirm>
              ) : null}
              <Button type="primary" loading={save.isPending} onClick={() => form.submit()}>
                Kaydet
              </Button>
            </Space>
          }
        >
          <Form form={form} layout="vertical" onFinish={onSubmit}>
            <AnnouncementForm announcement={current} />
          </Form>
        </Drawer>
      </Card>
      <FeedsCard />
    </Flex>
  );
}
