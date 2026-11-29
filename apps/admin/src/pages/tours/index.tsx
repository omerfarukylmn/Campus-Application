import { PlusOutlined } from '@ant-design/icons';
import { formatDistanceTr, TOUR_RULES } from '@kampus/shared';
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
  Space,
  Switch,
  Table,
  Tag,
  Typography,
} from 'antd';
import { useState } from 'react';
import { errorMessage } from '../../core/api-client';
import { type TourAdmin, type TourInput, useAdminTours, useDeleteTour, useSaveTour } from './api';
import { StopsField } from './stops-field';

const PAGE_SIZE = 20;

/**
 * Kampüs turları — Sahibi: Üye 4
 * Tur ekle/düzenle, durakları sırala, yayımla. Mesafe duraklardan hesaplanır; süre boş bırakılırsa
 * yürüme süresi + her durakta 4 dakika olarak gösterilir.
 */
export default function ToursPage() {
  const { message } = App.useApp();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState<string | undefined>();
  const [editingId, setEditingId] = useState<string | 'new' | null>(null);
  const [form] = Form.useForm<TourInput>();
  const { data, isFetching, error } = useAdminTours(page, PAGE_SIZE, search);
  const save = useSaveTour();
  const remove = useDeleteTour();
  const editing =
    editingId && editingId !== 'new' ? (data?.data.find((t) => t.id === editingId) ?? null) : null;

  const open = (tour: TourAdmin | 'new') => {
    setEditingId(tour === 'new' ? 'new' : tour.id);
    form.resetFields();
    form.setFieldsValue(
      tour === 'new'
        ? { isPublished: false, isFeatured: false, sortOrder: 0, stops: [] }
        : {
            title: tour.title,
            summary: tour.summary,
            description: tour.description,
            coverUrl: tour.coverUrl,
            durationMinutes: tour.durationMinutes,
            isFeatured: tour.isFeatured,
            isPublished: tour.isPublished,
            sortOrder: tour.sortOrder,
            stops: tour.stops.map((s) => ({ placeId: s.place.id, note: s.note })),
          },
    );
  };

  const onSubmit = async (values: TourInput) => {
    try {
      const saved = await save.mutateAsync({
        id: editing?.id,
        input: {
          ...values,
          coverUrl: values.coverUrl?.trim() ? values.coverUrl.trim() : null,
          durationMinutes: values.durationMinutes ?? null,
          stops: (values.stops ?? []).map((s) => ({ placeId: s.placeId, note: s.note ?? '' })),
        },
      });
      message.success('Tur kaydedildi');
      setEditingId(saved.id);
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  const onDelete = async (id: string) => {
    try {
      await remove.mutateAsync(id);
      message.success('Tur silindi');
      setEditingId(null);
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  return (
    <Card>
      <Space style={{ width: '100%', justifyContent: 'space-between', marginBottom: 16 }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Turlar
        </Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => open('new')}>
          Yeni tur
        </Button>
      </Space>
      <Input.Search
        allowClear
        placeholder="Tur ara"
        style={{ width: 280, marginBottom: 16 }}
        onSearch={(value) => {
          setPage(1);
          setSearch(value || undefined);
        }}
      />

      {error ? (
        <Alert type="error" showIcon title={errorMessage(error)} style={{ marginBottom: 16 }} />
      ) : null}

      <Table<TourAdmin>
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
          {
            title: 'Tur',
            render: (_: unknown, record) => (
              <>
                <Space size={4}>
                  <Typography.Text strong>{record.title}</Typography.Text>
                  {record.isFeatured ? <Tag color="blue">Önerilen</Tag> : null}
                </Space>
                <br />
                <Typography.Text type="secondary">{record.summary || '—'}</Typography.Text>
              </>
            ),
          },
          { title: 'Durak', width: 80, render: (_: unknown, record) => record.stops.length },
          {
            title: 'Süre',
            width: 140,
            render: (_: unknown, record) =>
              record.durationMinutes ? (
                `${record.durationMinutes} dk`
              ) : (
                <Typography.Text type="secondary">
                  {record.effectiveMinutes} dk (hesap)
                </Typography.Text>
              ),
          },
          {
            title: 'Mesafe',
            width: 100,
            render: (_: unknown, record) => formatDistanceTr(record.distanceMeters),
          },
          { title: 'Sıra', dataIndex: 'sortOrder', width: 70 },
          {
            title: 'Durum',
            width: 120,
            render: (_: unknown, record) =>
              record.isPublished ? <Tag color="green">Yayında</Tag> : <Tag>Taslak</Tag>,
          },
        ]}
      />

      <Drawer
        title={editing ? editing.title : 'Yeni tur'}
        open={editingId !== null}
        onClose={() => setEditingId(null)}
        size="large"
        destroyOnHidden
        extra={
          <Space>
            {editing ? (
              <Popconfirm
                title="Tur silinsin mi?"
                okText="Sil"
                cancelText="Vazgeç"
                onConfirm={() => onDelete(editing.id)}
              >
                <Button danger loading={remove.isPending}>
                  Sil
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
          <Form.Item
            label="Başlık"
            name="title"
            rules={[
              {
                required: true,
                whitespace: true,
                min: TOUR_RULES.TITLE_MIN,
                max: TOUR_RULES.TITLE_MAX,
              },
            ]}
          >
            <Input maxLength={TOUR_RULES.TITLE_MAX} />
          </Form.Item>
          <Form.Item label="Kısa açıklama" name="summary" extra="Listede başlığın altında görünür">
            <Input maxLength={TOUR_RULES.SUMMARY_MAX} showCount />
          </Form.Item>
          <Form.Item label="Tur hakkında" name="description">
            <Input.TextArea
              autoSize={{ minRows: 2, maxRows: 6 }}
              maxLength={TOUR_RULES.DESCRIPTION_MAX}
              showCount
            />
          </Form.Item>
          <Form.Item label="Kapak görseli adresi" name="coverUrl">
            <Input placeholder="https://" />
          </Form.Item>
          <Space wrap size="large">
            <Form.Item
              label="Süre (dk)"
              name="durationMinutes"
              extra={
                editing ? `Boşsa hesaplanan: ${editing.effectiveMinutes} dk` : 'Boşsa hesaplanır'
              }
            >
              <InputNumber min={5} max={600} style={{ width: 140 }} />
            </Form.Item>
            <Form.Item label="Sıra" name="sortOrder">
              <InputNumber min={0} max={1000} style={{ width: 100 }} />
            </Form.Item>
            <Form.Item label="Önerilen" name="isFeatured" valuePropName="checked">
              <Switch />
            </Form.Item>
            <Form.Item
              label="Yayında"
              name="isPublished"
              valuePropName="checked"
              extra={`En az ${TOUR_RULES.STOPS_MIN} aktif durak gerekir`}
            >
              <Switch />
            </Form.Item>
          </Space>
          <Divider titlePlacement="start">Duraklar</Divider>
          <StopsField tour={editing} />
        </Form>
      </Drawer>
    </Card>
  );
}
