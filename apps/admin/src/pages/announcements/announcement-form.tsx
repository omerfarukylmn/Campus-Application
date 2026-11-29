import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import {
  Alert,
  AutoComplete,
  Button,
  Checkbox,
  Divider,
  Form,
  Input,
  Radio,
  Select,
  Space,
  Switch,
} from 'antd';
import type { Announcement, AnnouncementCategory, AnnouncementInput } from './api';
import {
  CATEGORY_LABELS,
  formatDate,
  fromLocalInput,
  toLocalInput,
  UNIT_SUGGESTIONS,
} from './labels';

type PublishMode = 'now' | 'at' | 'draft';

export interface AnnouncementFormValues {
  title: string;
  category: AnnouncementCategory;
  unit: string;
  body: string;
  publishMode: PublishMode;
  publishAt?: string;
  expiresAt?: string;
  isPinned: boolean;
  notify: boolean;
  keyDates: { label: string; value: string }[];
  attachments: { name: string; url: string }[];
}

export function initialValues(announcement: Announcement | null): AnnouncementFormValues {
  if (!announcement) {
    return {
      title: '',
      category: 'ACADEMIC',
      unit: '',
      body: '',
      publishMode: 'now',
      isPinned: false,
      notify: false,
      keyDates: [],
      attachments: [],
    };
  }
  return {
    title: announcement.title,
    category: announcement.category,
    unit: announcement.unit,
    body: announcement.body,
    publishMode: announcement.publishedAt ? 'at' : 'draft',
    publishAt: toLocalInput(announcement.publishedAt),
    expiresAt: toLocalInput(announcement.expiresAt),
    isPinned: announcement.isPinned,
    notify: announcement.notify,
    keyDates: announcement.keyDates,
    attachments: announcement.attachments,
  };
}

export function toInput(values: AnnouncementFormValues): AnnouncementInput {
  const publishedAt =
    values.publishMode === 'now'
      ? new Date().toISOString()
      : values.publishMode === 'at'
        ? fromLocalInput(values.publishAt)
        : null;
  return {
    title: values.title.trim(),
    category: values.category,
    unit: values.unit.trim(),
    body: values.body.trim(),
    publishedAt,
    expiresAt: fromLocalInput(values.expiresAt),
    isPinned: values.isPinned,
    notify: values.notify,
    keyDates: values.keyDates ?? [],
    attachments: values.attachments ?? [],
  };
}

/** Duyuru formu: metin, yayın zamanı, sabitleme, bildirim, önemli tarihler ve ekler */
export function AnnouncementForm({ announcement }: { announcement: Announcement | null }) {
  const form = Form.useFormInstance<AnnouncementFormValues>();
  const mode = Form.useWatch('publishMode', form);
  const notified = announcement?.notifiedAt;

  return (
    <>
      <Form.Item label="Başlık" name="title" rules={[{ required: true, min: 5, max: 140 }]}>
        <Input showCount maxLength={140} />
      </Form.Item>
      <Space.Compact block>
        <Form.Item
          label="Kategori"
          name="category"
          rules={[{ required: true }]}
          style={{ width: '40%' }}
        >
          <Select
            options={Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ value, label }))}
          />
        </Form.Item>
        <Form.Item
          label="Yayımlayan birim"
          name="unit"
          rules={[{ required: true, min: 2, max: 80 }]}
          style={{ width: '60%' }}
        >
          <AutoComplete
            options={UNIT_SUGGESTIONS.map((value) => ({ value }))}
            filterOption={(input, option) =>
              (option?.value ?? '').toLocaleLowerCase('tr').includes(input.toLocaleLowerCase('tr'))
            }
          />
        </Form.Item>
      </Space.Compact>
      <Form.Item
        label="Metin"
        name="body"
        rules={[{ required: true, min: 10, max: 10000 }]}
        extra="Paragrafları boş bir satırla ayırın. İlk paragraf listede özet olarak görünür."
      >
        <Input.TextArea autoSize={{ minRows: 8, maxRows: 18 }} showCount maxLength={10000} />
      </Form.Item>

      <Divider titlePlacement="start">Yayın</Divider>
      <Form.Item name="publishMode">
        <Radio.Group
          options={[
            { value: 'now', label: 'Hemen yayınla' },
            { value: 'at', label: 'Belirli bir zamanda' },
            { value: 'draft', label: 'Taslak' },
          ]}
        />
      </Form.Item>
      {mode === 'at' ? (
        <Form.Item
          label="Yayın zamanı"
          name="publishAt"
          rules={[{ required: true, message: 'Yayın zamanını seçin' }]}
          extra="Gelecekte bir zaman seçerseniz duyuru o anda kendiliğinden yayına girer."
        >
          <Input type="datetime-local" />
        </Form.Item>
      ) : null}
      <Form.Item label="Yayından kalkış (isteğe bağlı)" name="expiresAt">
        <Input type="datetime-local" />
      </Form.Item>
      <Form.Item label="Listenin başına sabitle" name="isPinned" valuePropName="checked">
        <Switch />
      </Form.Item>
      {notified ? (
        <Alert
          type="success"
          showIcon
          title={`Bildirim ${formatDate(notified)} tarihinde gönderildi`}
          style={{ marginBottom: 16 }}
        />
      ) : (
        <Form.Item name="notify" valuePropName="checked">
          <Checkbox>Yayına girince bütün kullanıcılara bildirim gönder</Checkbox>
        </Form.Item>
      )}

      <Divider titlePlacement="start">Önemli tarihler</Divider>
      <Form.List name="keyDates">
        {(fields, { add, remove }) => (
          <>
            {fields.map((field) => (
              <Space key={field.key} align="baseline" style={{ display: 'flex' }}>
                <Form.Item name={[field.name, 'label']} rules={[{ required: true, max: 40 }]}>
                  <Input placeholder="Final sınavları" />
                </Form.Item>
                <Form.Item name={[field.name, 'value']} rules={[{ required: true, max: 40 }]}>
                  <Input placeholder="5–16 Oca 2027" />
                </Form.Item>
                <Button
                  aria-label="Tarihi kaldır"
                  icon={<DeleteOutlined />}
                  onClick={() => remove(field.name)}
                />
              </Space>
            ))}
            <Button
              icon={<PlusOutlined />}
              disabled={fields.length >= 8}
              onClick={() => add({ label: '', value: '' })}
            >
              Tarih ekle
            </Button>
          </>
        )}
      </Form.List>

      <Divider titlePlacement="start">Ekler</Divider>
      <Form.List name="attachments">
        {(fields, { add, remove }) => (
          <>
            {fields.map((field) => (
              <Space key={field.key} align="baseline" style={{ display: 'flex' }}>
                <Form.Item name={[field.name, 'name']} rules={[{ required: true, max: 80 }]}>
                  <Input placeholder="Final_Programi.pdf" />
                </Form.Item>
                <Form.Item
                  name={[field.name, 'url']}
                  rules={[
                    {
                      required: true,
                      type: 'url',
                      pattern: /^https:\/\//,
                      message: 'https:// ile başlayan adres',
                    },
                  ]}
                >
                  <Input placeholder="https://" style={{ width: 280 }} />
                </Form.Item>
                <Button
                  aria-label="Eki kaldır"
                  icon={<DeleteOutlined />}
                  onClick={() => remove(field.name)}
                />
              </Space>
            ))}
            <Button
              icon={<PlusOutlined />}
              disabled={fields.length >= 5}
              onClick={() => add({ name: '', url: '' })}
            >
              Ek ekle
            </Button>
          </>
        )}
      </Form.List>
    </>
  );
}
