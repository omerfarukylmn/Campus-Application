import { PlusOutlined } from '@ant-design/icons';
import { DISH_CATEGORIES, MENU_RULES } from '@kampus/shared';
import {
  Alert,
  App,
  Button,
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
  type DishAdmin,
  type DishCategory,
  type DishFilters,
  type DishInput,
  useDeleteDish,
  useDishes,
  useSaveDish,
} from './api';
import { DISH_CATEGORY_COLORS, DISH_CATEGORY_LABELS } from './labels';

const PAGE_SIZE = 20;
const CATEGORY_OPTIONS = DISH_CATEGORIES.map((value) => ({
  value,
  label: DISH_CATEGORY_LABELS[value],
}));

/** Yemek kataloğu: ekle, düzenle, kaldır. Puanlar öğrencilerin yemek yorumlarından gelir. */
export function DishesTab() {
  const { message } = App.useApp();
  const [filters, setFilters] = useState<DishFilters>({ page: 1, limit: PAGE_SIZE });
  const [editingId, setEditingId] = useState<string | 'new' | null>(null);
  const [form] = Form.useForm<DishInput>();
  const { data, isFetching, error } = useDishes(filters);
  const save = useSaveDish();
  const remove = useDeleteDish();
  const editing =
    editingId && editingId !== 'new' ? (data?.data.find((d) => d.id === editingId) ?? null) : null;

  const open = (dish: DishAdmin | 'new') => {
    setEditingId(dish === 'new' ? 'new' : dish.id);
    form.resetFields();
    form.setFieldsValue(
      dish === 'new'
        ? { category: 'MAIN', isVegetarian: false }
        : {
            name: dish.name,
            category: dish.category,
            calories: dish.calories,
            isVegetarian: dish.isVegetarian,
          },
    );
  };

  const onSubmit = async (values: DishInput) => {
    try {
      await save.mutateAsync({
        id: editing?.id,
        input: { ...values, calories: values.calories ?? null },
      });
      message.success('Yemek kaydedildi');
      setEditingId(null);
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  const onDelete = async (id: string) => {
    try {
      await remove.mutateAsync(id);
      message.success('Yemek katalogdan kaldırıldı');
      setEditingId(null);
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  return (
    <>
      <Space wrap style={{ width: '100%', justifyContent: 'space-between', marginBottom: 16 }}>
        <Space wrap>
          <Input.Search
            allowClear
            placeholder="Yemek ara"
            style={{ width: 240 }}
            onSearch={(search) =>
              setFilters((f) => ({ ...f, page: 1, search: search || undefined }))
            }
          />
          <Select<DishCategory | 'ALL'>
            value={filters.category ?? 'ALL'}
            style={{ width: 180 }}
            onChange={(category) =>
              setFilters((f) => ({
                ...f,
                page: 1,
                category: category === 'ALL' ? undefined : category,
              }))
            }
            options={[{ value: 'ALL', label: 'Bütün türler' }, ...CATEGORY_OPTIONS]}
          />
        </Space>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => open('new')}>
          Yeni yemek
        </Button>
      </Space>

      {error ? (
        <Alert type="error" showIcon title={errorMessage(error)} style={{ marginBottom: 16 }} />
      ) : null}

      <Table<DishAdmin>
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
            title: 'Yemek',
            render: (_: unknown, record) => (
              <Space>
                {record.name}
                {record.isVegetarian ? <Tag color="green">Vejetaryen</Tag> : null}
              </Space>
            ),
          },
          {
            title: 'Tür',
            dataIndex: 'category',
            width: 150,
            render: (category: DishCategory) => (
              <Tag color={DISH_CATEGORY_COLORS[category]}>{DISH_CATEGORY_LABELS[category]}</Tag>
            ),
          },
          {
            title: 'Kalori',
            dataIndex: 'calories',
            width: 100,
            render: (calories: number | null) => (calories === null ? '—' : `${calories} kcal`),
          },
          { title: 'Çıktığı öğün', dataIndex: 'servedCount', width: 120 },
          {
            title: 'Puan',
            width: 140,
            render: (_: unknown, record) =>
              record.ratingCount > 0 ? (
                <Typography.Text>
                  ★ {record.average?.toLocaleString('tr-TR', { minimumFractionDigits: 1 })}{' '}
                  <Typography.Text type="secondary">({record.ratingCount})</Typography.Text>
                </Typography.Text>
              ) : (
                <Typography.Text type="secondary">—</Typography.Text>
              ),
          },
        ]}
      />

      <Drawer
        title={editing ? editing.name : 'Yeni yemek'}
        open={editingId !== null}
        onClose={() => setEditingId(null)}
        destroyOnHidden
        extra={
          <Space>
            {editing ? (
              <Popconfirm
                title="Yemek katalogdan kaldırılsın mı?"
                description="Bugün veya ileri bir tarihteki menüdeyse önce menüden çıkarılmalı."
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
          <Form.Item
            label="Ad"
            name="name"
            rules={[
              {
                required: true,
                whitespace: true,
                min: MENU_RULES.DISH_NAME_MIN,
                max: MENU_RULES.DISH_NAME_MAX,
              },
            ]}
          >
            <Input maxLength={MENU_RULES.DISH_NAME_MAX} />
          </Form.Item>
          <Form.Item label="Tür" name="category" rules={[{ required: true }]}>
            <Select options={CATEGORY_OPTIONS} />
          </Form.Item>
          <Form.Item label="Kalori (porsiyon)" name="calories">
            <InputNumber
              min={0}
              max={MENU_RULES.CALORIES_MAX}
              suffix="kcal"
              style={{ width: 200 }}
            />
          </Form.Item>
          <Form.Item label="Vejetaryen" name="isVegetarian" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Drawer>
    </>
  );
}
