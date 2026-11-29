import { EnvironmentOutlined, PlusOutlined } from '@ant-design/icons';
import { PLACE_CATEGORIES, PLACE_RULES } from '@kampus/shared';
import {
  Alert,
  App,
  Button,
  Card,
  Drawer,
  Form,
  Input,
  InputNumber,
  Popconfirm,
  Segmented,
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
  type PlaceAdmin,
  type PlaceCategory,
  type PlaceFilters,
  type PlaceInput,
  useAdminPlaces,
  useDeletePlace,
  useSavePlace,
} from './api';
import { mapUrl, PLACE_CATEGORY_COLORS, PLACE_CATEGORY_LABELS, parseLatLng } from './labels';

const PAGE_SIZE = 20;
type ActiveFilter = 'all' | 'active' | 'inactive';

const CATEGORY_OPTIONS = PLACE_CATEGORIES.map((value) => ({
  value,
  label: PLACE_CATEGORY_LABELS[value],
}));

/** Boş bırakılan isteğe bağlı alanlar null gider (değeri silmek için) */
const orNull = (value: string | undefined | null) => (value?.trim() ? value.trim() : null);

/**
 * Harita noktaları — Sahibi: Üye 4
 * Uygulamadaki haritada görünen fakülte, yemekhane, durak, ATM ... Konum Google Haritalar'dan
 * kopyalanan "enlem, boylam" yapıştırılarak girilir. Turların durakları bu noktalardan seçilir.
 */
export default function PlacesPage() {
  const { message } = App.useApp();
  const [filters, setFilters] = useState<PlaceFilters>({ page: 1, limit: PAGE_SIZE });
  const [active, setActive] = useState<ActiveFilter>('all');
  const [editingId, setEditingId] = useState<string | 'new' | null>(null);
  const [coords, setCoords] = useState('');
  const [form] = Form.useForm<PlaceInput>();
  const query = { ...filters, active: active === 'all' ? undefined : active === 'active' };
  const { data, isFetching, error } = useAdminPlaces(query);
  const save = useSavePlace();
  const remove = useDeletePlace();
  const editing =
    editingId && editingId !== 'new' ? (data?.data.find((p) => p.id === editingId) ?? null) : null;
  const lat = Form.useWatch('lat', form);
  const lng = Form.useWatch('lng', form);

  const open = (place: PlaceAdmin | 'new') => {
    setEditingId(place === 'new' ? 'new' : place.id);
    setCoords('');
    form.resetFields();
    form.setFieldsValue(
      place === 'new'
        ? { category: 'FACULTY', isActive: true, photos: [] }
        : {
            name: place.name,
            category: place.category,
            lat: place.lat,
            lng: place.lng,
            locationHint: place.locationHint,
            openingHours: place.openingHours,
            phone: place.phone,
            description: place.description,
            photos: place.photos,
            isActive: place.isActive,
          },
    );
  };

  const pasteCoords = (text: string) => {
    setCoords(text);
    const point = parseLatLng(text);
    if (point) form.setFieldsValue(point);
  };

  const onSubmit = async (values: PlaceInput) => {
    try {
      await save.mutateAsync({
        id: editing?.id,
        input: {
          ...values,
          description: values.description?.trim() ?? '',
          locationHint: orNull(values.locationHint),
          openingHours: orNull(values.openingHours),
          phone: orNull(values.phone),
          photos: values.photos ?? [],
        },
      });
      message.success('Nokta kaydedildi');
      setEditingId(null);
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  const onDelete = async (id: string) => {
    try {
      await remove.mutateAsync(id);
      message.success('Nokta kaldırıldı');
      setEditingId(null);
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  return (
    <Card>
      <Space style={{ width: '100%', justifyContent: 'space-between', marginBottom: 16 }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Harita noktaları
        </Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => open('new')}>
          Yeni nokta
        </Button>
      </Space>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input.Search
          allowClear
          placeholder="Ad veya tarif ara"
          style={{ width: 240 }}
          onSearch={(search) => setFilters((f) => ({ ...f, page: 1, search: search || undefined }))}
        />
        <Select<PlaceCategory | 'ALL'>
          value={filters.category ?? 'ALL'}
          style={{ width: 160 }}
          onChange={(category) =>
            setFilters((f) => ({
              ...f,
              page: 1,
              category: category === 'ALL' ? undefined : category,
            }))
          }
          options={[{ value: 'ALL', label: 'Bütün türler' }, ...CATEGORY_OPTIONS]}
        />
        <Segmented<ActiveFilter>
          value={active}
          onChange={(value) => {
            setActive(value);
            setFilters((f) => ({ ...f, page: 1 }));
          }}
          options={[
            { value: 'all', label: 'Tümü' },
            { value: 'active', label: 'Aktif' },
            { value: 'inactive', label: 'Pasif' },
          ]}
        />
      </Space>

      {error ? (
        <Alert type="error" showIcon title={errorMessage(error)} style={{ marginBottom: 16 }} />
      ) : null}

      <Table<PlaceAdmin>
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
            title: 'Ad',
            render: (_: unknown, record) => (
              <>
                <Typography.Text strong>{record.name}</Typography.Text>
                {record.locationHint ? (
                  <>
                    <br />
                    <Typography.Text type="secondary">{record.locationHint}</Typography.Text>
                  </>
                ) : null}
              </>
            ),
          },
          {
            title: 'Tür',
            dataIndex: 'category',
            width: 130,
            render: (category: PlaceCategory) => (
              <Tag color={PLACE_CATEGORY_COLORS[category]}>{PLACE_CATEGORY_LABELS[category]}</Tag>
            ),
          },
          {
            title: 'Konum',
            width: 200,
            render: (_: unknown, record) => (
              <Typography.Link
                href={mapUrl(record.lat, record.lng)}
                target="_blank"
                onClick={(e) => e.stopPropagation()}
              >
                <EnvironmentOutlined /> {record.lat.toFixed(5)}, {record.lng.toFixed(5)}
              </Typography.Link>
            ),
          },
          { title: 'Turda', dataIndex: 'tourCount', width: 90 },
          {
            title: 'Durum',
            dataIndex: 'isActive',
            width: 100,
            render: (isActive: boolean) =>
              isActive ? <Tag color="green">Aktif</Tag> : <Tag>Pasif</Tag>,
          },
        ]}
      />

      <Drawer
        title={editing ? editing.name : 'Yeni nokta'}
        open={editingId !== null}
        onClose={() => setEditingId(null)}
        size="large"
        destroyOnHidden
        extra={
          <Space>
            {editing ? (
              <Popconfirm
                title="Nokta kaldırılsın mı?"
                description="Bir turun durağıysa önce turdan çıkarın ya da pasife alın."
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
                {
                  required: true,
                  whitespace: true,
                  min: PLACE_RULES.NAME_MIN,
                  max: PLACE_RULES.NAME_MAX,
                },
              ]}
              style={{ width: '60%' }}
            >
              <Input maxLength={PLACE_RULES.NAME_MAX} />
            </Form.Item>
            <Form.Item
              label="Tür"
              name="category"
              rules={[{ required: true }]}
              style={{ width: '40%' }}
            >
              <Select options={CATEGORY_OPTIONS} />
            </Form.Item>
          </Space.Compact>
          <Form.Item
            label="Konumu yapıştır"
            extra="Google Haritalar'da yere sağ tıklayın, en üstteki “38.67…, 39.19…” satırına tıklayıp buraya yapıştırın."
            validateStatus={coords && !parseLatLng(coords) ? 'error' : undefined}
            help={coords && !parseLatLng(coords) ? 'Enlem, boylam olarak okunamadı' : undefined}
          >
            <Input
              value={coords}
              onChange={(e) => pasteCoords(e.target.value)}
              placeholder="38.6775, 39.1975"
              allowClear
            />
          </Form.Item>
          <Space.Compact block>
            <Form.Item
              label="Enlem"
              name="lat"
              rules={[{ required: true }]}
              style={{ width: '50%' }}
            >
              <InputNumber min={-90} max={90} step={0.0001} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item
              label="Boylam"
              name="lng"
              rules={[{ required: true }]}
              style={{ width: '50%' }}
            >
              <InputNumber min={-180} max={180} step={0.0001} style={{ width: '100%' }} />
            </Form.Item>
          </Space.Compact>
          {typeof lat === 'number' && typeof lng === 'number' ? (
            <Typography.Link
              href={mapUrl(lat, lng)}
              target="_blank"
              style={{ display: 'block', marginTop: -12, marginBottom: 16 }}
            >
              <EnvironmentOutlined /> Haritada kontrol et
            </Typography.Link>
          ) : null}
          <Form.Item
            label="Bina içi tarif"
            name="locationHint"
            rules={[{ max: PLACE_RULES.LOCATION_HINT_MAX }]}
          >
            <Input placeholder="Örn. B blok, zemin kat" maxLength={PLACE_RULES.LOCATION_HINT_MAX} />
          </Form.Item>
          <Space.Compact block>
            <Form.Item
              label="Çalışma saatleri"
              name="openingHours"
              rules={[{ max: PLACE_RULES.HOURS_MAX }]}
              style={{ width: '60%' }}
            >
              <Input placeholder="08:00–17:00 · Hafta içi" />
            </Form.Item>
            <Form.Item
              label="Telefon"
              name="phone"
              rules={[{ pattern: /^[0-9 +()-]{7,30}$/, message: 'Telefon numarası geçersiz' }]}
              style={{ width: '40%' }}
            >
              <Input placeholder="(0424) 237 00 00" />
            </Form.Item>
          </Space.Compact>
          <Form.Item label="Açıklama" name="description">
            <Input.TextArea
              autoSize={{ minRows: 2, maxRows: 6 }}
              showCount
              maxLength={PLACE_RULES.DESCRIPTION_MAX}
            />
          </Form.Item>
          <Form.Item
            label="Fotoğraf adresleri"
            name="photos"
            extra="Her adresi yazıp Enter'a basın (https://). Fotoğraf yükleme media modülüyle gelecek."
          >
            <Select
              mode="tags"
              open={false}
              maxCount={PLACE_RULES.PHOTOS_MAX}
              placeholder="https://"
            />
          </Form.Item>
          <Form.Item
            label="Aktif"
            name="isActive"
            valuePropName="checked"
            extra="Pasif nokta haritada görünmez; turlarda bu durak atlanır."
          >
            <Switch />
          </Form.Item>
        </Form>
      </Drawer>
    </Card>
  );
}
