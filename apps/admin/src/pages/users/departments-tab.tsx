import { PlusOutlined } from '@ant-design/icons';
import {
  App,
  Button,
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
import {
  type Department,
  type DepartmentInput,
  useAdminDepartments,
  useDeleteDepartment,
  useSaveDepartment,
} from './api';

/** Kayıt formundaki bölüm listesi: ekle, düzenle, pasife al, sil (öğrencisi yoksa) */
export function DepartmentsTab() {
  const { message } = App.useApp();
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Department | 'new' | null>(null);
  const [form] = Form.useForm<DepartmentInput>();
  const { data, isFetching } = useAdminDepartments(page);
  const save = useSaveDepartment();
  const remove = useDeleteDepartment();

  const open = (department: Department | 'new') => {
    setEditing(department);
    form.setFieldsValue(
      department === 'new'
        ? { name: '', faculty: '', websiteUrl: null, sortOrder: 0, isActive: true }
        : {
            name: department.name,
            faculty: department.faculty,
            websiteUrl: department.websiteUrl,
            sortOrder: department.sortOrder,
            isActive: department.isActive,
          },
    );
  };

  const onSubmit = async (input: DepartmentInput) => {
    try {
      await save.mutateAsync({
        id: editing === 'new' ? undefined : editing?.id,
        input: { ...input, websiteUrl: input.websiteUrl?.trim() || null },
      });
      message.success('Bölüm kaydedildi');
      setEditing(null);
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  return (
    <>
      <Space style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => open('new')}>
          Yeni bölüm
        </Button>
      </Space>
      <Table<Department>
        rowKey="id"
        loading={isFetching}
        dataSource={data?.data ?? []}
        onRow={(record) => ({ onClick: () => open(record), style: { cursor: 'pointer' } })}
        pagination={{
          current: page,
          pageSize: 50,
          total: data?.meta.total ?? 0,
          onChange: setPage,
        }}
        columns={[
          { title: 'Bölüm', dataIndex: 'name' },
          { title: 'Fakülte', dataIndex: 'faculty' },
          {
            title: 'Web sitesi',
            dataIndex: 'websiteUrl',
            render: (url: string | null) =>
              url ? (
                <Typography.Link href={url} target="_blank" onClick={(e) => e.stopPropagation()}>
                  {url.replace(/^https?:\/\//, '')}
                </Typography.Link>
              ) : (
                <Typography.Text type="warning">Yok — bölüm duyuruları gelmez</Typography.Text>
              ),
          },
          {
            title: 'Durum',
            dataIndex: 'isActive',
            width: 110,
            render: (active: boolean) =>
              active ? <Tag color="green">Aktif</Tag> : <Tag>Pasif</Tag>,
          },
          {
            title: '',
            width: 90,
            render: (_: unknown, record) => (
              <Popconfirm
                title="Bölüm silinsin mi?"
                description="Öğrencisi olan bölüm silinmez; pasife alın."
                okText="Sil"
                cancelText="Vazgeç"
                onConfirm={(e) => {
                  e?.stopPropagation();
                  remove.mutateAsync(record.id).then(
                    () => message.success('Bölüm silindi'),
                    (err: unknown) => message.error(errorMessage(err)),
                  );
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
        title={editing === 'new' ? 'Yeni bölüm' : 'Bölümü düzenle'}
        open={editing !== null}
        onClose={() => setEditing(null)}
        destroyOnHidden
        extra={
          <Button type="primary" loading={save.isPending} onClick={() => form.submit()}>
            Kaydet
          </Button>
        }
      >
        <Form form={form} layout="vertical" onFinish={onSubmit}>
          <Form.Item label="Bölüm adı" name="name" rules={[{ required: true, min: 2, max: 100 }]}>
            <Input placeholder="Yazılım Mühendisliği" />
          </Form.Item>
          <Form.Item label="Fakülte" name="faculty" rules={[{ required: true, min: 2, max: 100 }]}>
            <Input placeholder="Teknoloji Fakültesi" />
          </Form.Item>
          <Form.Item
            label="Web sitesi"
            name="websiteUrl"
            extra="Bu bölümdeki öğrencilere duyurular bu sitenin “Duyurular” sayfasından gösterilir."
            rules={[{ type: 'url', message: 'https:// ile başlayan bir adres yazın' }]}
          >
            <Input placeholder="https://bilgisayarmf.firat.edu.tr" />
          </Form.Item>
          <Form.Item label="Sıra" name="sortOrder">
            <InputNumber min={0} />
          </Form.Item>
          <Form.Item label="Aktif (kayıt formunda görünür)" name="isActive" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Drawer>
    </>
  );
}
