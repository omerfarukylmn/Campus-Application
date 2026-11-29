import { DeleteOutlined, EnvironmentOutlined, PlusOutlined } from '@ant-design/icons';
import { DORM_AMENITIES, DORM_RULES, KYK_TIERS } from '@kampus/shared';
import {
  Alert,
  App,
  Badge,
  Button,
  Card,
  Divider,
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
import { usePlaceOptions } from '../places/api';
import { mapUrl, parseLatLng } from '../places/labels';
import {
  type DormAdmin,
  type DormFilters,
  type DormGender,
  type DormInput,
  type DormType,
  useAdminDorms,
  useDeleteDorm,
  useSaveDorm,
} from './api';
import {
  DORM_AMENITY_LABELS,
  DORM_GENDER_LABELS,
  DORM_TYPE_COLORS,
  DORM_TYPE_LABELS,
  formatDate,
  formatRange,
  toKurus,
  toTl,
} from './labels';
import { ManagersField } from './managers-field';

const PAGE_SIZE = 20;
type ActiveFilter = 'all' | 'active' | 'inactive';
type Vacancy = 'unknown' | 'yes' | 'no';

interface RoomForm {
  name: string;
  description?: string;
  capacity?: number | null;
  priceTl?: number | null;
  isAvailable?: Vacancy;
}

interface DormForm {
  name: string;
  type: DormType;
  gender: DormGender;
  lat: number;
  lng: number;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  capacity?: number | null;
  kykTier?: number | null;
  placeId?: string | null;
  description?: string;
  amenities?: string[];
  priceNote?: string | null;
  priceSource?: string | null;
  hasVacancy: Vacancy;
  photos?: string[];
  rooms?: RoomForm[];
  isActive: boolean;
}

const orNull = (value: string | undefined | null) => (value?.trim() ? value.trim() : null);
const fromVacancy = (v: Vacancy | undefined) => (v === 'yes' ? true : v === 'no' ? false : null);
const toVacancy = (v: boolean | null): Vacancy => (v === null ? 'unknown' : v ? 'yes' : 'no');

const VACANCY_OPTIONS = [
  { value: 'unknown', label: 'Bilinmiyor' },
  { value: 'yes', label: 'Var' },
  { value: 'no', label: 'Yok' },
];

/**
 * Panel → Yurtlar → Yurtlar sekmesi. Sahibi: Üye 6
 * Yurdu ekle/düzenle: bilgiler, konum, oda tipleri ve fiyatlar, imkânlar, haritadaki nokta ve
 * yetkililer. KYK yurdunda ücret tariften gelir; oda tiplerine fiyat yazılmaz.
 */
export function DormsTab() {
  const { message } = App.useApp();
  const [filters, setFilters] = useState<DormFilters>({ page: 1, limit: PAGE_SIZE });
  const [active, setActive] = useState<ActiveFilter>('all');
  const [editingId, setEditingId] = useState<string | 'new' | null>(null);
  const [coords, setCoords] = useState('');
  const [form] = Form.useForm<DormForm>();
  const query = { ...filters, active: active === 'all' ? undefined : active === 'active' };
  const { data, isFetching, error } = useAdminDorms(query);
  const places = usePlaceOptions();
  const save = useSaveDorm();
  const remove = useDeleteDorm();
  const editing =
    editingId && editingId !== 'new' ? (data?.data.find((d) => d.id === editingId) ?? null) : null;
  const type = Form.useWatch('type', form);
  const lat = Form.useWatch('lat', form);
  const lng = Form.useWatch('lng', form);
  const placeOptions = (places.data ?? [])
    .filter((p) => p.category === 'DORM')
    .map((p) => ({ value: p.id, label: p.name }));

  const open = (dorm: DormAdmin | 'new') => {
    setEditingId(dorm === 'new' ? 'new' : dorm.id);
    setCoords('');
    form.resetFields();
    form.setFieldsValue(
      dorm === 'new'
        ? { type: 'PRIVATE', gender: 'FEMALE', isActive: true, hasVacancy: 'unknown', rooms: [] }
        : {
            name: dorm.name,
            type: dorm.type,
            gender: dorm.gender,
            lat: dorm.lat,
            lng: dorm.lng,
            address: dorm.address,
            phone: dorm.phone,
            email: dorm.email,
            website: dorm.website,
            capacity: dorm.capacity,
            kykTier: dorm.kykTier,
            placeId: dorm.placeId,
            description: dorm.description,
            amenities: dorm.amenities,
            priceNote: dorm.priceNote,
            priceSource: dorm.type === 'PRIVATE' ? dorm.priceSource : null,
            hasVacancy: toVacancy(dorm.hasVacancy),
            photos: dorm.photos,
            isActive: dorm.isActive,
            rooms: dorm.rooms.map((room) => ({
              name: room.name,
              description: room.description,
              capacity: room.capacity,
              priceTl: toTl(room.priceKurus),
              isAvailable: toVacancy(room.isAvailable),
            })),
          },
    );
  };

  const pasteCoords = (text: string) => {
    setCoords(text);
    const point = parseLatLng(text);
    if (point) form.setFieldsValue(point);
  };

  const onSubmit = async (values: DormForm) => {
    const kyk = values.type === 'KYK';
    try {
      await save.mutateAsync({
        id: editing?.id,
        input: {
          name: values.name.trim(),
          type: values.type,
          gender: values.gender,
          lat: values.lat,
          lng: values.lng,
          address: orNull(values.address),
          phone: orNull(values.phone),
          email: orNull(values.email),
          website: orNull(values.website),
          capacity: values.capacity ?? null,
          kykTier: kyk ? ((values.kykTier ?? null) as DormInput['kykTier']) : null,
          placeId: values.placeId ?? null,
          description: values.description?.trim() ?? '',
          amenities: (values.amenities ?? []) as DormInput['amenities'],
          priceNote: orNull(values.priceNote),
          priceSource: kyk ? null : orNull(values.priceSource),
          hasVacancy: fromVacancy(values.hasVacancy),
          photos: values.photos ?? [],
          isActive: values.isActive,
          rooms: (values.rooms ?? []).map((room) => ({
            name: room.name.trim(),
            description: room.description?.trim() ?? '',
            capacity: room.capacity ?? null,
            priceKurus: kyk ? null : toKurus(room.priceTl),
            isAvailable: fromVacancy(room.isAvailable),
          })),
        },
      });
      message.success('Yurt kaydedildi');
      setEditingId(null);
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  const onDelete = async (id: string) => {
    try {
      await remove.mutateAsync(id);
      message.success('Yurt kaldırıldı');
      setEditingId(null);
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  return (
    <>
      <Space style={{ width: '100%', justifyContent: 'space-between', marginBottom: 16 }} wrap>
        <Space wrap>
          <Input.Search
            allowClear
            placeholder="Ad veya adres ara"
            style={{ width: 240 }}
            onSearch={(search) =>
              setFilters((f) => ({ ...f, page: 1, search: search || undefined }))
            }
          />
          <Select<DormType | 'ALL'>
            value={filters.type ?? 'ALL'}
            style={{ width: 150 }}
            onChange={(value) =>
              setFilters((f) => ({ ...f, page: 1, type: value === 'ALL' ? undefined : value }))
            }
            options={[
              { value: 'ALL', label: 'Bütün yurtlar' },
              { value: 'KYK', label: DORM_TYPE_LABELS.KYK },
              { value: 'PRIVATE', label: DORM_TYPE_LABELS.PRIVATE },
            ]}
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
        <Button type="primary" icon={<PlusOutlined />} onClick={() => open('new')}>
          Yeni yurt
        </Button>
      </Space>

      {error ? (
        <Alert type="error" showIcon title={errorMessage(error)} style={{ marginBottom: 16 }} />
      ) : null}

      <Table<DormAdmin>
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
            title: 'Yurt',
            render: (_: unknown, record) => (
              <>
                <Typography.Text strong>{record.name}</Typography.Text>
                {record.address ? (
                  <>
                    <br />
                    <Typography.Text type="secondary">{record.address}</Typography.Text>
                  </>
                ) : null}
              </>
            ),
          },
          {
            title: 'Tür',
            width: 170,
            render: (_: unknown, record) => (
              <Space size={4} wrap>
                <Tag color={DORM_TYPE_COLORS[record.type]}>{DORM_TYPE_LABELS[record.type]}</Tag>
                <Tag>{DORM_GENDER_LABELS[record.gender]}</Tag>
              </Space>
            ),
          },
          {
            title: 'Aylık',
            width: 230,
            render: (_: unknown, record) => (
              <>
                {formatRange(record.price)}
                {record.priceUnofficial ? (
                  <>
                    <br />
                    <Typography.Text type="warning">Tarife kesinleşmedi</Typography.Text>
                  </>
                ) : null}
              </>
            ),
          },
          {
            title: 'Yetkili',
            width: 170,
            render: (_: unknown, record) =>
              record.managers.length > 0 ? (
                record.managers.map((m) => m.fullName).join(', ')
              ) : (
                <Typography.Text type="secondary">—</Typography.Text>
              ),
          },
          {
            title: 'Durum',
            width: 160,
            render: (_: unknown, record) => (
              <Space size={4} wrap>
                {record.isActive ? <Tag color="green">Aktif</Tag> : <Tag>Pasif</Tag>}
                {record.pendingRevisionId ? (
                  <Badge status="warning" text="Güncelleme bekliyor" />
                ) : null}
              </Space>
            ),
          },
        ]}
      />

      <Drawer
        title={editing ? editing.name : 'Yeni yurt'}
        open={editingId !== null}
        onClose={() => setEditingId(null)}
        size="large"
        destroyOnHidden
        extra={
          <Space>
            {editing ? (
              <Popconfirm
                title="Yurt kaldırılsın mı?"
                description="Yetkilileri çıkarılır, bekleyen güncellemesi reddedilir."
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
        {editing?.pendingRevisionId ? (
          <Alert
            type="warning"
            showIcon
            title="Yurt yetkilisinin onay bekleyen güncellemesi var"
            description="Onay kuyruğu → Yurt güncellemeleri sekmesinden inceleyin. Onaylanırsa buradaki bilgilerin (açıklama, iletişim, imkânlar, odalar) yerine geçer."
            style={{ marginBottom: 16 }}
          />
        ) : null}
        <Form form={form} layout="vertical" onFinish={onSubmit}>
          <Form.Item
            label="Ad"
            name="name"
            rules={[
              {
                required: true,
                whitespace: true,
                min: DORM_RULES.NAME_MIN,
                max: DORM_RULES.NAME_MAX,
              },
            ]}
          >
            <Input maxLength={DORM_RULES.NAME_MAX} />
          </Form.Item>
          <Space.Compact block>
            <Form.Item
              label="Tür"
              name="type"
              rules={[{ required: true }]}
              style={{ width: '50%' }}
            >
              <Select
                options={[
                  { value: 'KYK', label: DORM_TYPE_LABELS.KYK },
                  { value: 'PRIVATE', label: DORM_TYPE_LABELS.PRIVATE },
                ]}
              />
            </Form.Item>
            <Form.Item
              label="Kimler için"
              name="gender"
              rules={[{ required: true }]}
              style={{ width: '50%' }}
            >
              <Select
                options={[
                  { value: 'FEMALE', label: DORM_GENDER_LABELS.FEMALE },
                  { value: 'MALE', label: DORM_GENDER_LABELS.MALE },
                ]}
              />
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
              placeholder="38.6747, 39.1847"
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
            label="Haritadaki nokta"
            name="placeId"
            extra="Uygulamanın haritasındaki yurt noktası; noktaya dokunan öğrenci bu yurdun sayfasına gelir."
          >
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              loading={places.isFetching}
              options={placeOptions}
              placeholder="Harita noktalarından seçin (isteğe bağlı)"
            />
          </Form.Item>
          <Form.Item label="Adres" name="address" rules={[{ max: DORM_RULES.ADDRESS_MAX }]}>
            <Input maxLength={DORM_RULES.ADDRESS_MAX} />
          </Form.Item>
          <Space.Compact block>
            <Form.Item label="Telefon" name="phone" style={{ width: '50%' }}>
              <Input placeholder="(0424) 000 00 00" maxLength={30} />
            </Form.Item>
            <Form.Item
              label="E-posta"
              name="email"
              rules={[{ type: 'email', message: 'E-posta adresi geçersiz' }]}
              style={{ width: '50%' }}
            >
              <Input maxLength={120} />
            </Form.Item>
          </Space.Compact>
          <Form.Item
            label="Web sitesi"
            name="website"
            rules={[{ type: 'url', message: 'https:// ile başlayan bir adres yazın' }]}
          >
            <Input placeholder="https://" maxLength={200} />
          </Form.Item>
          <Space.Compact block>
            <Form.Item label="Kapasite (yatak)" name="capacity" style={{ width: '50%' }}>
              <InputNumber min={1} max={20000} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="Boş yer" name="hasVacancy" style={{ width: '50%' }}>
              <Select options={VACANCY_OPTIONS} />
            </Form.Item>
          </Space.Compact>
          <Form.Item label="Açıklama" name="description">
            <Input.TextArea
              autoSize={{ minRows: 3, maxRows: 8 }}
              maxLength={DORM_RULES.DESCRIPTION_MAX}
              showCount
            />
          </Form.Item>
          <Form.Item label="İmkânlar" name="amenities">
            <Select
              mode="multiple"
              allowClear
              options={DORM_AMENITIES.map((value) => ({
                value,
                label: DORM_AMENITY_LABELS[value],
              }))}
              placeholder="Wi-Fi, yemek, güvenlik ..."
            />
          </Form.Item>
          <Form.Item
            label="Fotoğraflar"
            name="photos"
            extra={`https:// ile başlayan adresler, en fazla ${DORM_RULES.PHOTOS_MAX}. İlk fotoğraf kapak olur.`}
          >
            <Select mode="tags" tokenSeparators={[' ', ',']} maxCount={DORM_RULES.PHOTOS_MAX} />
          </Form.Item>

          <Divider titlePlacement="start">Fiyatlar</Divider>
          {type === 'KYK' ? (
            <>
              <Alert
                type="info"
                showIcon
                title="KYK ücretleri “KYK tarifesi” sekmesinden gelir"
                description="Yurdun ücret tipi biliniyorsa seçin; bilinmiyorsa uygulamada Tip 1–6 aralığı görünür."
                style={{ marginBottom: 16 }}
              />
              <Form.Item label="Ücret tipi" name="kykTier">
                <Select
                  allowClear
                  placeholder="Bilinmiyor"
                  options={KYK_TIERS.map((tier) => ({ value: tier, label: `Tip ${tier}` }))}
                />
              </Form.Item>
            </>
          ) : (
            <Form.Item
              label="Fiyatın kaynağı"
              name="priceSource"
              extra="Örn. “Yurdun web sitesi”, “Telefonla teyit (Ekim 2026)”. Yetkilinin onaylanan güncellemesinde “Yurt yetkilisi” yazılır."
            >
              <Input maxLength={120} />
            </Form.Item>
          )}
          <Form.Item
            label="Fiyat notu"
            name="priceNote"
            rules={[{ max: DORM_RULES.PRICE_NOTE_MAX }]}
          >
            <Input
              placeholder="10 ay sözleşme · depozito 1 aylık"
              maxLength={DORM_RULES.PRICE_NOTE_MAX}
            />
          </Form.Item>
          <Form.List name="rooms">
            {(fields, { add, remove: removeRoom }) => (
              <Space orientation="vertical" style={{ width: '100%' }}>
                {fields.map((field) => (
                  <Card
                    key={field.key}
                    size="small"
                    title={`Oda tipi ${field.name + 1}`}
                    extra={
                      <Button
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        aria-label="Oda tipini sil"
                        onClick={() => removeRoom(field.name)}
                      />
                    }
                  >
                    <Form.Item
                      label="Ad"
                      name={[field.name, 'name']}
                      rules={[{ required: true, whitespace: true, max: DORM_RULES.ROOM_NAME_MAX }]}
                    >
                      <Input placeholder="2 kişilik banyolu" maxLength={DORM_RULES.ROOM_NAME_MAX} />
                    </Form.Item>
                    <Form.Item label="Açıklama" name={[field.name, 'description']}>
                      <Input maxLength={DORM_RULES.ROOM_DESCRIPTION_MAX} />
                    </Form.Item>
                    <Space.Compact block>
                      <Form.Item
                        label="Kişi"
                        name={[field.name, 'capacity']}
                        style={{ width: '25%' }}
                      >
                        <InputNumber min={1} max={12} style={{ width: '100%' }} />
                      </Form.Item>
                      {type === 'KYK' ? null : (
                        <Form.Item
                          label="Aylık (TL)"
                          name={[field.name, 'priceTl']}
                          style={{ width: '40%' }}
                        >
                          <InputNumber
                            min={1}
                            max={DORM_RULES.PRICE_MAX_KURUS / 100}
                            precision={2}
                            decimalSeparator=","
                            style={{ width: '100%' }}
                          />
                        </Form.Item>
                      )}
                      <Form.Item
                        label="Boş yer"
                        name={[field.name, 'isAvailable']}
                        initialValue="unknown"
                        style={{ width: '35%' }}
                      >
                        <Select options={VACANCY_OPTIONS} />
                      </Form.Item>
                    </Space.Compact>
                  </Card>
                ))}
                {fields.length < DORM_RULES.ROOMS_MAX ? (
                  <Button icon={<PlusOutlined />} onClick={() => add({ isAvailable: 'unknown' })}>
                    Oda tipi ekle
                  </Button>
                ) : null}
              </Space>
            )}
          </Form.List>

          <Divider />
          <Form.Item label="Uygulamada görünsün" name="isActive" valuePropName="checked">
            <Switch />
          </Form.Item>
          {editing ? (
            <Typography.Text type="secondary">
              Fiyatlar son güncelleme: {formatDate(editing.pricesUpdatedAt)}
            </Typography.Text>
          ) : null}
        </Form>

        {editing ? (
          <>
            <Divider titlePlacement="start">Yurt yetkilileri</Divider>
            <ManagersField dorm={editing} />
          </>
        ) : null}
      </Drawer>
    </>
  );
}
