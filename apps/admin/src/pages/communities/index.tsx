import { PlusOutlined } from '@ant-design/icons';
import {
  Alert,
  App,
  Button,
  Card,
  Divider,
  Drawer,
  Form,
  Input,
  InputNumber,
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Typography,
} from 'antd';
import { useState } from 'react';
import { errorMessage } from '../../core/api-client';
import {
  type CommunityAdmin,
  type CommunityCategory,
  type CommunityInput,
  useAdminCommunities,
  useDeleteCommunity,
  useSaveCommunity,
} from './api';
import { COMMUNITY_CATEGORY_LABELS } from './labels';
import { ManagersField } from './managers-field';

const PAGE_SIZE = 20;

/** Boş bırakılan isteğe bağlı alanlar null gider (değeri silmek için) */
const orNull = (value: string | undefined | null) => (value?.trim() ? value.trim() : null);

/**
 * Topluluklar — Sahibi: Üye 3
 * Topluluk ekle/düzenle, pasife al, yönetici ata. Etkinliklerin onayı "Onay kuyruğu" sayfasında.
 */
export default function CommunitiesPage() {
  const { message } = App.useApp();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState<string | undefined>();
  const [editingId, setEditingId] = useState<string | 'new' | null>(null);
  const [form] = Form.useForm<CommunityInput>();
  const { data, isFetching, error } = useAdminCommunities(page, PAGE_SIZE, search);
  const save = useSaveCommunity();
  const remove = useDeleteCommunity();
  const editing =
    editingId && editingId !== 'new' ? (data?.data.find((c) => c.id === editingId) ?? null) : null;

  const open = (community: CommunityAdmin | 'new') => {
    setEditingId(community === 'new' ? 'new' : community.id);
    form.resetFields();
    form.setFieldsValue(
      community === 'new'
        ? { isActive: true, category: 'TECHNOLOGY' }
        : {
            name: community.name,
            category: community.category,
            description: community.description,
            foundedYear: community.foundedYear,
            instagram: community.instagram,
            contactEmail: community.contactEmail,
            logoUrl: community.logoUrl,
            isActive: community.isActive,
          },
    );
  };

  const onSubmit = async (values: CommunityInput) => {
    try {
      const saved = await save.mutateAsync({
        id: editing?.id,
        input: {
          ...values,
          instagram: orNull(values.instagram),
          contactEmail: orNull(values.contactEmail),
          logoUrl: orNull(values.logoUrl),
          foundedYear: values.foundedYear ?? null,
        },
      });
      message.success('Topluluk kaydedildi');
      // Yeni toplulukta çekmece açık kalır: yönetici atanabilsin
      setEditingId(saved.id);
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  const onDelete = async (id: string) => {
    try {
      await remove.mutateAsync(id);
      message.success('Topluluk kaldırıldı');
      setEditingId(null);
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  return (
    <Card>
      <Space style={{ width: '100%', justifyContent: 'space-between', marginBottom: 16 }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Topluluklar
        </Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => open('new')}>
          Yeni topluluk
        </Button>
      </Space>
      <Input.Search
        allowClear
        placeholder="Topluluk ara"
        style={{ width: 280, marginBottom: 16 }}
        onSearch={(value) => {
          setPage(1);
          setSearch(value || undefined);
        }}
      />

      {error ? (
        <Alert type="error" showIcon title={errorMessage(error)} style={{ marginBottom: 16 }} />
      ) : null}

      <Table<CommunityAdmin>
        rowKey="id"
        loading={isFetching}
        dataSource={data?.data ?? []}
        onRow={(record) => ({ onClick: () => open(record), style: { cursor: 'pointer' } })}
        pagination={{
          current: page,
          pageSize: PAGE_SIZE,
          total: data?.meta.total ?? 0,
          showSizeChanger: false,
          onChange: setPage,
        }}
        columns={[
          { title: 'Ad', dataIndex: 'name' },
          {
            title: 'Kategori',
            dataIndex: 'category',
            width: 140,
            render: (category: CommunityCategory) => COMMUNITY_CATEGORY_LABELS[category],
          },
          {
            title: 'Yöneticiler',
            dataIndex: 'managers',
            render: (managers: CommunityAdmin['managers']) =>
              managers.length ? managers.map((m) => m.fullName).join(', ') : '—',
          },
          { title: 'Takipçi', dataIndex: 'followerCount', width: 100 },
          { title: 'Etkinlik', dataIndex: 'eventCount', width: 100 },
          {
            title: 'Durum',
            dataIndex: 'isActive',
            width: 100,
            render: (active: boolean) =>
              active ? <Tag color="green">Aktif</Tag> : <Tag>Pasif</Tag>,
          },
        ]}
      />

      <Drawer
        title={editing ? editing.name : 'Yeni topluluk'}
        open={editingId !== null}
        onClose={() => setEditingId(null)}
        size="large"
        destroyOnHidden
        extra={
          <Space>
            {editing ? (
              <Popconfirm
                title="Topluluk kaldırılsın mı?"
                description="Yaklaşan etkinliği varsa önce onlar iptal edilmeli."
                okText="Kaldır"
                cancelText="Vazgeç"
                onConfirm={() => onDelete(editing.id)}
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
          <Form.Item label="Ad" name="name" rules={[{ required: true, min: 2, max: 80 }]}>
            <Input />
          </Form.Item>
          <Space.Compact block>
            <Form.Item
              label="Kategori"
              name="category"
              rules={[{ required: true }]}
              style={{ width: '60%' }}
            >
              <Select
                options={Object.entries(COMMUNITY_CATEGORY_LABELS).map(([value, label]) => ({
                  value,
                  label,
                }))}
              />
            </Form.Item>
            <Form.Item label="Kuruluş yılı" name="foundedYear" style={{ width: '40%' }}>
              <InputNumber min={1975} max={2100} style={{ width: '100%' }} />
            </Form.Item>
          </Space.Compact>
          <Form.Item
            label="Açıklama"
            name="description"
            rules={[{ required: true, min: 20, max: 1000 }]}
          >
            <Input.TextArea autoSize={{ minRows: 3, maxRows: 8 }} showCount maxLength={1000} />
          </Form.Item>
          <Space.Compact block>
            <Form.Item label="Instagram" name="instagram" style={{ width: '50%' }}>
              <Input prefix="@" placeholder="kullaniciadi" />
            </Form.Item>
            <Form.Item
              label="İletişim e-postası"
              name="contactEmail"
              rules={[{ type: 'email' }]}
              style={{ width: '50%' }}
            >
              <Input />
            </Form.Item>
          </Space.Compact>
          <Form.Item
            label="Logo adresi"
            name="logoUrl"
            extra="Fotoğraf yükleme media modülüyle gelecek; şimdilik https:// adresi yazılabilir."
          >
            <Input placeholder="https://" />
          </Form.Item>
          <Form.Item
            label="Aktif"
            name="isActive"
            valuePropName="checked"
            extra="Pasif topluluk uygulamada görünmez ve etkinlik açamaz."
          >
            <Switch />
          </Form.Item>
        </Form>

        {editing ? (
          <>
            <Divider titlePlacement="start">Yöneticiler</Divider>
            <ManagersField key={editing.id} community={editing} />
          </>
        ) : null}
      </Drawer>
    </Card>
  );
}
