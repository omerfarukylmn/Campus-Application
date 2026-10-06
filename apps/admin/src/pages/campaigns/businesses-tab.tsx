import { PlusOutlined } from '@ant-design/icons';
import { BUSINESS_CATEGORIES, CAMPAIGN_RULES } from '@kampus/shared';
import {
  Alert,
  App,
  Button,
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
} from 'antd';
import { useState } from 'react';
import { errorMessage } from '../../core/api-client';
import {
  type BusinessAdmin,
  type BusinessCategory,
  type BusinessInput,
  useAdminBusinesses,
  useDeleteBusiness,
  useSaveBusiness,
} from './api';
import { BUSINESS_CATEGORY_LABELS } from './labels';
import { OwnersField } from './owners-field';

const PAGE_SIZE = 20;

/** Boş bırakılan isteğe bağlı alanlar null gider (değeri silmek için) */
const orNull = (value: string | undefined | null) => (value?.trim() ? value.trim() : null);

/** İşletmeler: ekle/düzenle, pasife al, sahip ata. Kampanyaları sahipleri uygulamadan açar. */
export function BusinessesTab() {
  const { message } = App.useApp();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState<string | undefined>();
  const [editingId, setEditingId] = useState<string | 'new' | null>(null);
  const [form] = Form.useForm<BusinessInput>();
  const { data, isFetching, error } = useAdminBusinesses(page, PAGE_SIZE, search);
  const save = useSaveBusiness();
  const remove = useDeleteBusiness();
  const editing =
    editingId && editingId !== 'new' ? (data?.data.find((b) => b.id === editingId) ?? null) : null;

  const open = (business: BusinessAdmin | 'new') => {
    setEditingId(business === 'new' ? 'new' : business.id);
    form.resetFields();
    form.setFieldsValue(
      business === 'new'
        ? { isActive: true, category: 'FOOD' }
        : {
            name: business.name,
            category: business.category,
            description: business.description,
            address: business.address,
            lat: business.lat,
            lng: business.lng,
            phone: business.phone,
            openingHours: business.openingHours,
            logoUrl: business.logoUrl,
            isActive: business.isActive,
          },
    );
  };

  const onSubmit = async (values: BusinessInput) => {
    try {
      const saved = await save.mutateAsync({
        id: editing?.id,
        input: {
          ...values,
          description: values.description?.trim() ?? '',
          phone: orNull(values.phone),
          openingHours: orNull(values.openingHours),
          logoUrl: orNull(values.logoUrl),
          lat: values.lat ?? null,
          lng: values.lng ?? null,
        },
      });
      message.success('İşletme kaydedildi');
      // Yeni işletmede çekmece açık kalır: sahip atanabilsin
      setEditingId(saved.id);
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  const onDelete = async (id: string) => {
    try {
      await remove.mutateAsync(id);
      message.success('İşletme kaldırıldı');
      setEditingId(null);
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  return (
    <>
      <Space wrap style={{ width: '100%', justifyContent: 'space-between', marginBottom: 16 }}>
        <Input.Search
          allowClear
          placeholder="İşletme veya adres ara"
          style={{ width: 280 }}
          onSearch={(value) => {
            setPage(1);
            setSearch(value || undefined);
          }}
        />
        <Button type="primary" icon={<PlusOutlined />} onClick={() => open('new')}>
          Yeni işletme
        </Button>
      </Space>

      {error ? (
        <Alert type="error" showIcon title={errorMessage(error)} style={{ marginBottom: 16 }} />
      ) : null}

      <Table<BusinessAdmin>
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
            title: 'Tür',
            dataIndex: 'category',
            width: 130,
            render: (category: BusinessCategory) => BUSINESS_CATEGORY_LABELS[category],
          },
          { title: 'Adres', dataIndex: 'address', ellipsis: true },
          {
            title: 'Sahipler',
            dataIndex: 'owners',
            render: (owners: BusinessAdmin['owners']) =>
              owners.length ? owners.map((o) => o.fullName).join(', ') : '—',
          },
          { title: 'Kampanya', dataIndex: 'campaignCount', width: 100 },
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
        title={editing ? editing.name : 'Yeni işletme'}
        open={editingId !== null}
        onClose={() => setEditingId(null)}
        size="large"
        destroyOnHidden
        extra={
          <Space>
            {editing ? (
              <Popconfirm
                title="İşletme kaldırılsın mı?"
                description="Yayında veya onay bekleyen kampanyası varsa kaldırılamaz; pasife alabilirsin."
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
          <Space.Compact block>
            <Form.Item
              label="Ad"
              name="name"
              rules={[
                { required: true, whitespace: true, min: 2, max: CAMPAIGN_RULES.BUSINESS_NAME_MAX },
              ]}
              style={{ width: '60%' }}
            >
              <Input maxLength={CAMPAIGN_RULES.BUSINESS_NAME_MAX} />
            </Form.Item>
            <Form.Item
              label="Tür"
              name="category"
              rules={[{ required: true }]}
              style={{ width: '40%' }}
            >
              <Select
                options={BUSINESS_CATEGORIES.map((value) => ({
                  value,
                  label: BUSINESS_CATEGORY_LABELS[value],
                }))}
              />
            </Form.Item>
          </Space.Compact>
          <Form.Item label="Tanıtım" name="description">
            <Input.TextArea
              autoSize={{ minRows: 2, maxRows: 6 }}
              showCount
              maxLength={CAMPAIGN_RULES.BUSINESS_DESCRIPTION_MAX}
            />
          </Form.Item>
          <Form.Item label="Adres" name="address" rules={[{ required: true, min: 3, max: 160 }]}>
            <Input maxLength={160} />
          </Form.Item>
          <Space.Compact block>
            <Form.Item
              label="Enlem"
              name="lat"
              style={{ width: '50%' }}
              extra="Yol tarifi için (yoksa adres kullanılır)"
            >
              <InputNumber min={-90} max={90} step={0.0001} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="Boylam" name="lng" style={{ width: '50%' }}>
              <InputNumber min={-180} max={180} step={0.0001} style={{ width: '100%' }} />
            </Form.Item>
          </Space.Compact>
          <Space.Compact block>
            <Form.Item
              label="Telefon"
              name="phone"
              rules={[{ pattern: /^[0-9 +()-]{7,20}$/, message: 'Telefon numarası geçersiz' }]}
              style={{ width: '50%' }}
            >
              <Input placeholder="0424 000 00 00" />
            </Form.Item>
            <Form.Item
              label="Çalışma saatleri"
              name="openingHours"
              rules={[{ max: 40 }]}
              style={{ width: '50%' }}
            >
              <Input placeholder="09:00–23:00" />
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
            extra="Pasif işletme ve kampanyaları uygulamada görünmez; yeni kampanya açılamaz."
          >
            <Switch />
          </Form.Item>
        </Form>

        {editing ? (
          <>
            <Divider titlePlacement="start">Sahipler</Divider>
            <OwnersField key={editing.id} business={editing} />
          </>
        ) : null}
      </Drawer>
    </>
  );
}
