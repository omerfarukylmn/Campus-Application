import { PlusOutlined } from '@ant-design/icons';
import {
  App,
  Button,
  Card,
  Drawer,
  Form,
  Input,
  InputNumber,
  Popconfirm,
  Space,
  Switch,
  Table,
  Tag,
  Typography,
} from 'antd';
import { useState } from 'react';
import { errorMessage } from '../../core/api-client';
import { type CreateLinkInput, type Link, useAdminLinks, useDeleteLink, useSaveLink } from './api';

const PAGE_SIZE = 20;

/**
 * Önemli linkler — Sahibi: Üye 1
 * ÖRNEK PANEL SAYFASI: filtreli tablo → satıra tıkla → sağdan açılan çekmecede düzenle.
 * Diğer panel sayfaları bu kalıbı izler.
 */
export default function LinksPage() {
  const { message } = App.useApp();
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Link | 'new' | null>(null);
  const [form] = Form.useForm<CreateLinkInput>();

  const { data, isFetching, error } = useAdminLinks(page, PAGE_SIZE);
  const saveLink = useSaveLink();
  const deleteLink = useDeleteLink();

  const openDrawer = (link: Link | 'new') => {
    setEditing(link);
    form.setFieldsValue(
      link === 'new'
        ? { title: '', url: '', icon: undefined, sortOrder: 0, isActive: true }
        : {
            title: link.title,
            url: link.url,
            iosUrl: link.iosUrl,
            androidUrl: link.androidUrl,
            icon: link.icon ?? undefined,
            sortOrder: link.sortOrder,
            isActive: link.isActive,
          },
    );
  };

  const onSubmit = async (values: CreateLinkInput) => {
    try {
      await saveLink.mutateAsync({
        id: editing === 'new' ? undefined : editing?.id,
        input: {
          ...values,
          iosUrl: values.iosUrl?.trim() || null,
          androidUrl: values.androidUrl?.trim() || null,
        },
      });
      message.success('Link kaydedildi');
      setEditing(null);
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  const onDelete = async (id: string) => {
    try {
      await deleteLink.mutateAsync(id);
      message.success('Link silindi');
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  return (
    <Card>
      <Space style={{ width: '100%', justifyContent: 'space-between', marginBottom: 16 }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Önemli linkler
        </Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openDrawer('new')}>
          Yeni link
        </Button>
      </Space>

      {error ? <Typography.Text type="danger">{errorMessage(error)}</Typography.Text> : null}

      <Table<Link>
        rowKey="id"
        loading={isFetching}
        dataSource={data?.data ?? []}
        onRow={(record) => ({ onClick: () => openDrawer(record), style: { cursor: 'pointer' } })}
        pagination={{
          current: page,
          pageSize: PAGE_SIZE,
          total: data?.meta.total ?? 0,
          onChange: setPage,
        }}
        columns={[
          { title: 'Sıra', dataIndex: 'sortOrder', width: 80 },
          { title: 'Başlık', dataIndex: 'title' },
          { title: 'Adres', dataIndex: 'url', ellipsis: true },
          {
            title: 'Durum',
            dataIndex: 'isActive',
            width: 110,
            render: (isActive: boolean) =>
              isActive ? <Tag color="green">Aktif</Tag> : <Tag>Pasif</Tag>,
          },
          {
            title: '',
            width: 90,
            render: (_: unknown, record) => (
              <Popconfirm
                title="Link silinsin mi?"
                okText="Sil"
                cancelText="Vazgeç"
                onConfirm={(e) => {
                  e?.stopPropagation();
                  void onDelete(record.id);
                }}
                onPopupClick={(e) => e.stopPropagation()}
              >
                <Button danger size="small" onClick={(e) => e.stopPropagation()}>
                  Sil
                </Button>
              </Popconfirm>
            ),
          },
        ]}
      />

      <Drawer
        title={editing === 'new' ? 'Yeni link' : 'Linki düzenle'}
        open={editing !== null}
        onClose={() => setEditing(null)}
        size="large"
        destroyOnHidden
        extra={
          <Button type="primary" loading={saveLink.isPending} onClick={() => form.submit()}>
            Kaydet
          </Button>
        }
      >
        <Form form={form} layout="vertical" onFinish={onSubmit}>
          <Form.Item label="Başlık" name="title" rules={[{ required: true, min: 2, max: 60 }]}>
            <Input />
          </Form.Item>
          <Form.Item label="Adres" name="url" rules={[{ required: true, type: 'url' }]}>
            <Input placeholder="https://" />
          </Form.Item>
          <Form.Item
            label="iPhone adresi (isteğe bağlı)"
            name="iosUrl"
            extra="Doluysa iPhone'da bu açılır. Ör. App Store'daki uygulama sayfası."
            rules={[{ type: 'url' }]}
          >
            <Input placeholder="https://apps.apple.com/..." />
          </Form.Item>
          <Form.Item
            label="Android adresi (isteğe bağlı)"
            name="androidUrl"
            extra="Doluysa Android'de bu açılır. Ör. Google Play'deki uygulama sayfası."
            rules={[{ type: 'url' }]}
          >
            <Input placeholder="https://play.google.com/store/apps/details?id=..." />
          </Form.Item>
          <Form.Item
            label="İkon adı"
            name="icon"
            extra="school, laptop, library, calendar, mail, food, bus"
          >
            <Input placeholder="school" />
          </Form.Item>
          <Form.Item label="Sıra" name="sortOrder">
            <InputNumber min={0} />
          </Form.Item>
          <Form.Item label="Aktif" name="isActive" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Drawer>
    </Card>
  );
}
