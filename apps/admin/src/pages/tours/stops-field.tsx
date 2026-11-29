import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  DeleteOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { TOUR_RULES } from '@kampus/shared';
import { Button, Card, Empty, Form, Input, Select, Space, Tag, Typography } from 'antd';
import { usePlaceOptions } from '../places/api';
import { PLACE_CATEGORY_LABELS } from '../places/labels';
import type { TourAdmin } from './api';

/**
 * Turun durakları: haritadaki noktalardan seçilir, sırası oklarla değişir, her durağa kısa
 * anlatım yazılır. Pasif noktadaki durak uygulamada atlanır (etiketle gösterilir).
 */
export function StopsField({ tour }: { tour: TourAdmin | null }) {
  const places = usePlaceOptions();
  const options = [
    ...(places.data ?? []).map((p) => ({
      value: p.id,
      label: `${p.name} · ${PLACE_CATEGORY_LABELS[p.category]}`,
    })),
    // Pasife alınmış durak noktaları da seçili görünebilsin
    ...(tour?.stops ?? [])
      .filter((s) => !s.placeActive)
      .map((s) => ({ value: s.place.id, label: `${s.place.name} (pasif)` })),
  ];
  const inactive = new Set(
    (tour?.stops ?? []).filter((s) => !s.placeActive).map((s) => s.place.id),
  );

  return (
    <Form.List name="stops">
      {(fields, { add, remove, move }) => (
        <Space orientation="vertical" style={{ width: '100%' }}>
          {fields.length === 0 ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Henüz durak yok" />
          ) : null}
          {fields.map((field, index) => (
            <Card key={field.key} size="small">
              <Space align="start" style={{ width: '100%' }}>
                <Typography.Text
                  strong
                  style={{ width: 24, display: 'inline-block', paddingTop: 5 }}
                >
                  {index + 1}
                </Typography.Text>
                <Space orientation="vertical" style={{ flex: 1, width: 440 }}>
                  <Form.Item
                    name={[field.name, 'placeId']}
                    rules={[{ required: true, message: 'Nokta seçin' }]}
                    style={{ marginBottom: 0 }}
                  >
                    <Select
                      showSearch
                      optionFilterProp="label"
                      placeholder="Harita noktası seçin"
                      options={options}
                      loading={places.isFetching}
                    />
                  </Form.Item>
                  <Form.Item
                    noStyle
                    shouldUpdate={(prev, next) =>
                      prev.stops?.[field.name]?.placeId !== next.stops?.[field.name]?.placeId
                    }
                  >
                    {({ getFieldValue }) =>
                      inactive.has(getFieldValue(['stops', field.name, 'placeId'])) ? (
                        <Tag color="warning">Nokta pasif: uygulamada bu durak atlanır</Tag>
                      ) : null
                    }
                  </Form.Item>
                  <Form.Item name={[field.name, 'note']} style={{ marginBottom: 0 }}>
                    <Input.TextArea
                      autoSize={{ minRows: 1, maxRows: 4 }}
                      maxLength={TOUR_RULES.STOP_NOTE_MAX}
                      placeholder="Bu durakta anlatılan (isteğe bağlı)"
                    />
                  </Form.Item>
                </Space>
                <Space orientation="vertical" size={4}>
                  <Button
                    size="small"
                    icon={<ArrowUpOutlined />}
                    aria-label="Yukarı"
                    disabled={index === 0}
                    onClick={() => move(index, index - 1)}
                  />
                  <Button
                    size="small"
                    icon={<ArrowDownOutlined />}
                    aria-label="Aşağı"
                    disabled={index === fields.length - 1}
                    onClick={() => move(index, index + 1)}
                  />
                  <Button
                    size="small"
                    danger
                    icon={<DeleteOutlined />}
                    aria-label="Durağı çıkar"
                    onClick={() => remove(field.name)}
                  />
                </Space>
              </Space>
            </Card>
          ))}
          <Button
            type="dashed"
            icon={<PlusOutlined />}
            block
            disabled={fields.length >= TOUR_RULES.STOPS_MAX}
            onClick={() => add({ note: '' })}
          >
            Durak ekle
          </Button>
        </Space>
      )}
    </Form.List>
  );
}
