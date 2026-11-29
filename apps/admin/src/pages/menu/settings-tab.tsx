import { Alert, App, Button, Form, Input, InputNumber, Skeleton, Space } from 'antd';
import { useEffect } from 'react';
import { errorMessage } from '../../core/api-client';
import { useMenuSettings, useSaveMenuSettings } from './api';
import { kurusToTl, tlToKurus } from './labels';

interface Values {
  studentPrice: number;
  staffPrice: number;
  lunchHours: string;
  dinnerHours: string;
}

const HOURS = /^\d{2}:\d{2}\s*[–-]\s*\d{2}:\d{2}$/;

/** Öğrenci ve personel fiyatı, öğün saatleri (uygulamada menünün üstünde görünür) */
export function SettingsTab() {
  const { message } = App.useApp();
  const [form] = Form.useForm<Values>();
  const settings = useMenuSettings();
  const save = useSaveMenuSettings();

  useEffect(() => {
    if (!settings.data) return;
    form.setFieldsValue({
      studentPrice: kurusToTl(settings.data.studentPriceKurus),
      staffPrice: kurusToTl(settings.data.staffPriceKurus),
      lunchHours: settings.data.lunchHours,
      dinnerHours: settings.data.dinnerHours,
    });
  }, [settings.data, form]);

  if (settings.isPending) return <Skeleton active />;
  if (settings.isError) return <Alert type="error" showIcon title={errorMessage(settings.error)} />;

  const onSubmit = async (values: Values) => {
    try {
      await save.mutateAsync({
        studentPriceKurus: tlToKurus(values.studentPrice),
        staffPriceKurus: tlToKurus(values.staffPrice),
        lunchHours: values.lunchHours.replace(/\s/g, ''),
        dinnerHours: values.dinnerHours.replace(/\s/g, ''),
      });
      message.success('Fiyat ve saatler kaydedildi');
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  const hoursRule = { pattern: HOURS, message: 'Saat aralığı 11:30–14:00 biçiminde olmalı' };
  return (
    <Form form={form} layout="vertical" onFinish={onSubmit} style={{ maxWidth: 480 }}>
      <Space.Compact block>
        <Form.Item
          label="Öğrenci fiyatı"
          name="studentPrice"
          rules={[{ required: true }]}
          style={{ width: '50%' }}
        >
          <InputNumber
            min={0}
            max={10000}
            step={0.5}
            precision={2}
            decimalSeparator=","
            suffix="TL"
            style={{ width: '100%' }}
          />
        </Form.Item>
        <Form.Item
          label="Personel fiyatı"
          name="staffPrice"
          rules={[{ required: true }]}
          style={{ width: '50%' }}
        >
          <InputNumber
            min={0}
            max={10000}
            step={0.5}
            precision={2}
            decimalSeparator=","
            suffix="TL"
            style={{ width: '100%' }}
          />
        </Form.Item>
      </Space.Compact>
      <Space.Compact block>
        <Form.Item
          label="Öğle saatleri"
          name="lunchHours"
          rules={[{ required: true }, hoursRule]}
          style={{ width: '50%' }}
        >
          <Input placeholder="11:30–14:00" />
        </Form.Item>
        <Form.Item
          label="Akşam saatleri"
          name="dinnerHours"
          rules={[{ required: true }, hoursRule]}
          style={{ width: '50%' }}
        >
          <Input placeholder="16:30–19:00" />
        </Form.Item>
      </Space.Compact>
      <Button type="primary" htmlType="submit" loading={save.isPending}>
        Kaydet
      </Button>
    </Form>
  );
}
