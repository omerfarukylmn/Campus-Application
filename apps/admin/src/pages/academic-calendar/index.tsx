import { PlusOutlined } from '@ant-design/icons';
import {
  ACADEMIC_CALENDAR_RULES,
  ACADEMIC_EVENT_KINDS,
  ACADEMIC_TERMS,
  type AcademicEventKind,
  formatDateRangeTr,
} from '@kampus/shared';
import {
  Alert,
  App,
  Button,
  Card,
  Drawer,
  Form,
  Input,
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
  type AcademicEvent,
  type AcademicEventInput,
  useAdminCalendar,
  useDeleteAcademicEvent,
  useSaveAcademicEvent,
} from './api';
import { KIND_COLOR, KIND_LABEL, TERM_LABEL } from './labels';

const NO_TERM = 'NONE';

interface FormValues {
  title: string;
  kind: AcademicEventKind;
  term: string;
  startDate: string;
  endDate?: string;
  estimated: boolean;
  note?: string;
}

/**
 * Akademik takvim — Sahibi: Üye 1
 * Fırat Üniversitesi genel akademik takviminin tarihleri. Üniversite takvimi güncellerse buradan
 * düzeltilir; mobilde anasayfa kartı, takvim ekranı ve bir gün önceki bildirimler bundan beslenir.
 */
export default function AcademicCalendarPage() {
  const { message } = App.useApp();
  const [year, setYear] = useState<string>();
  const [editing, setEditing] = useState<AcademicEvent | 'new' | null>(null);
  const [form] = Form.useForm<FormValues>();
  const { data, isFetching, error } = useAdminCalendar(year);
  const save = useSaveAcademicEvent();
  const remove = useDeleteAcademicEvent();

  const openDrawer = (event: AcademicEvent | 'new') => {
    setEditing(event);
    form.setFieldsValue(
      event === 'new'
        ? { title: '', kind: undefined, term: 'FALL', startDate: '', endDate: '', estimated: false }
        : {
            title: event.title,
            kind: event.kind,
            term: event.term ?? NO_TERM,
            startDate: event.startDate,
            endDate: event.endDate === event.startDate ? '' : event.endDate,
            estimated: event.estimated,
            note: event.note ?? '',
          },
    );
  };

  const onSubmit = async (values: FormValues) => {
    const input: AcademicEventInput = {
      academicYear:
        editing && editing !== 'new' ? editing.academicYear : (data?.academicYear ?? ''),
      term: values.term === NO_TERM ? null : (values.term as AcademicEventInput['term']),
      kind: values.kind,
      title: values.title.trim(),
      startDate: values.startDate,
      endDate: values.endDate || values.startDate,
      estimated: values.estimated,
      note: values.note?.trim() || null,
    };
    try {
      await save.mutateAsync({ id: editing && editing !== 'new' ? editing.id : undefined, input });
      message.success('Takvim güncellendi');
      setEditing(null);
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  const onDelete = async (id: string) => {
    try {
      await remove.mutateAsync(id);
      message.success('Tarih silindi');
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  return (
    <Card>
      <Space style={{ width: '100%', justifyContent: 'space-between', marginBottom: 16 }} wrap>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Akademik takvim {data ? `· ${data.academicYear}` : ''}
        </Typography.Title>
        <Space>
          {data && data.years.length > 1 ? (
            <Select
              value={data.academicYear}
              onChange={setYear}
              options={data.years.map((y) => ({ value: y, label: y }))}
              style={{ width: 140 }}
            />
          ) : null}
          <Button type="primary" icon={<PlusOutlined />} onClick={() => openDrawer('new')}>
            Yeni tarih
          </Button>
        </Space>
      </Space>

      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        message="Final, bütünleme, ders kaydı, ekle-bırak ve ders başlangıcından bir gün önce saat 10:00'da herkese bildirim gider. Tahmini tarihlere (ara ve mazeret sınavları) bildirim gitmez."
      />

      {error ? <Typography.Text type="danger">{errorMessage(error)}</Typography.Text> : null}

      <Table<AcademicEvent>
        rowKey="id"
        loading={isFetching}
        dataSource={data?.events ?? []}
        pagination={false}
        onRow={(record) => ({ onClick: () => openDrawer(record), style: { cursor: 'pointer' } })}
        columns={[
          {
            title: 'Tarih',
            width: 230,
            render: (_: unknown, r) =>
              formatDateRangeTr(r.startDate, r.endDate, { withYear: true }),
          },
          { title: 'Başlık', dataIndex: 'title' },
          {
            title: 'Tür',
            dataIndex: 'kind',
            width: 150,
            render: (kind: AcademicEventKind) => (
              <Tag color={KIND_COLOR[kind]}>{KIND_LABEL[kind]}</Tag>
            ),
          },
          {
            title: 'Dönem',
            dataIndex: 'term',
            width: 110,
            render: (term: AcademicEvent['term']) => (term ? TERM_LABEL[term] : '—'),
          },
          {
            title: '',
            width: 180,
            render: (_: unknown, record) => (
              <Space>
                {record.estimated ? <Tag color="gold">Tahmini</Tag> : null}
                <Popconfirm
                  title="Bu tarih silinsin mi?"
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
              </Space>
            ),
          },
        ]}
      />

      <Drawer
        title={editing === 'new' ? 'Yeni tarih' : 'Tarihi düzenle'}
        open={editing !== null}
        onClose={() => setEditing(null)}
        size="large"
        destroyOnHidden
        extra={
          <Button type="primary" loading={save.isPending} onClick={() => form.submit()}>
            Kaydet
          </Button>
        }
      >
        <Form form={form} layout="vertical" onFinish={onSubmit}>
          <Form.Item
            label="Başlık"
            name="title"
            rules={[
              {
                required: true,
                min: ACADEMIC_CALENDAR_RULES.TITLE_MIN,
                max: ACADEMIC_CALENDAR_RULES.TITLE_MAX,
              },
            ]}
          >
            <Input placeholder="Örn. Final sınavları" />
          </Form.Item>
          <Form.Item label="Tür" name="kind" rules={[{ required: true, message: 'Tür seç' }]}>
            <Select
              options={ACADEMIC_EVENT_KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))}
            />
          </Form.Item>
          <Form.Item label="Dönem" name="term">
            <Select
              options={[
                ...ACADEMIC_TERMS.map((t) => ({ value: t, label: TERM_LABEL[t] })),
                { value: NO_TERM, label: 'Dönemsiz (resmi tatil)' },
              ]}
            />
          </Form.Item>
          <Space size="large" wrap>
            <Form.Item
              label="Başlangıç"
              name="startDate"
              rules={[{ required: true, message: 'Başlangıç tarihini seç' }]}
            >
              <Input type="date" />
            </Form.Item>
            <Form.Item label="Bitiş" name="endDate" extra="Tek günse boş bırak">
              <Input type="date" />
            </Form.Item>
          </Space>
          <Form.Item
            label="Tahmini (günleri bölümler belirler)"
            name="estimated"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>
          <Form.Item label="Not" name="note" rules={[{ max: ACADEMIC_CALENDAR_RULES.NOTE_MAX }]}>
            <Input.TextArea rows={2} placeholder="Örn. 13 ve 14. haftalarda" />
          </Form.Item>
        </Form>
      </Drawer>
    </Card>
  );
}
