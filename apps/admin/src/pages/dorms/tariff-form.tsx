import { KYK_TIERS } from '@kampus/shared';
import {
  Alert,
  App,
  Button,
  Form,
  Input,
  InputNumber,
  Skeleton,
  Space,
  Switch,
  Typography,
} from 'antd';
import { useEffect } from 'react';
import { errorMessage } from '../../core/api-client';
import { useKykTariff, useUpdateKykTariff } from './api';
import { formatDate, toKurus, toTl } from './labels';

interface TariffForm {
  period: string;
  source: string;
  isOfficial: boolean;
  note?: string;
  tiers: (number | null)[];
}

/**
 * KYK ücret tarifesi (Tip 1–6, aylık TL). Bütün KYK yurtlarının fiyatı buradan gelir.
 * "Resmî" kapalıyken uygulamada "resmî olarak kesinleşmedi" uyarısı ve not görünür.
 */
export function TariffForm() {
  const { message } = App.useApp();
  const tariff = useKykTariff();
  const save = useUpdateKykTariff();
  const [form] = Form.useForm<TariffForm>();
  const isOfficial = Form.useWatch('isOfficial', form);

  useEffect(() => {
    if (tariff.isSuccess) {
      const row = tariff.data;
      form.setFieldsValue({
        period: row?.period ?? '',
        source: row?.source ?? '',
        isOfficial: row?.isOfficial ?? false,
        note: row?.note ?? '',
        tiers: KYK_TIERS.map(
          (tier) => toTl(row?.tiers.find((t) => t.tier === tier)?.priceKurus) ?? null,
        ),
      });
    }
  }, [tariff.isSuccess, tariff.data, form]);

  const onSubmit = async (values: TariffForm) => {
    try {
      await save.mutateAsync({
        period: values.period.trim(),
        source: values.source.trim(),
        isOfficial: values.isOfficial,
        note: values.note?.trim() ?? '',
        tiers: KYK_TIERS.map((tier, i) => ({ tier, priceKurus: toKurus(values.tiers[i]) ?? 0 })),
      });
      message.success('KYK tarifesi kaydedildi; bütün KYK yurtlarının fiyatı güncellendi');
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  if (tariff.isPending) return <Skeleton active />;
  if (tariff.isError) return <Alert type="error" showIcon title={errorMessage(tariff.error)} />;

  return (
    <Form form={form} layout="vertical" onFinish={onSubmit} style={{ maxWidth: 560 }}>
      <Typography.Paragraph type="secondary">
        Bütün KYK yurtlarının aylık ücreti bu tariften gelir. Yurdun ücret tipi biliniyorsa yurdun
        sayfasında o tip, bilinmiyorsa Tip 1–6 aralığı görünür.
        {tariff.data ? ` Son güncelleme: ${formatDate(tariff.data.updatedAt)}.` : ''}
      </Typography.Paragraph>
      <Space.Compact block>
        <Form.Item
          label="Dönem"
          name="period"
          rules={[{ required: true, whitespace: true, min: 4, max: 20 }]}
          style={{ width: '35%' }}
        >
          <Input placeholder="2026-2027" maxLength={20} />
        </Form.Item>
        <Form.Item
          label="Kaynak"
          name="source"
          rules={[{ required: true, whitespace: true, min: 2, max: 200 }]}
          style={{ width: '65%' }}
        >
          <Input placeholder="GSB duyurusu" maxLength={200} />
        </Form.Item>
      </Space.Compact>
      <Form.Item
        label="Resmî tarife"
        name="isOfficial"
        valuePropName="checked"
        extra={
          isOfficial
            ? 'Uygulamada “Resmî tarife” rozeti görünür.'
            : 'Kapalıyken uygulamada “Resmî olarak kesinleşmedi” uyarısı ve aşağıdaki not görünür.'
        }
      >
        <Switch />
      </Form.Item>
      <Form.Item label="Not" name="note" rules={[{ max: 500 }]}>
        <Input.TextArea autoSize={{ minRows: 2, maxRows: 5 }} maxLength={500} showCount />
      </Form.Item>
      <Typography.Title level={5}>Aylık ücretler (TL)</Typography.Title>
      <Space wrap>
        {KYK_TIERS.map((tier, i) => (
          <Form.Item
            key={tier}
            label={`Tip ${tier}`}
            name={['tiers', i]}
            rules={[{ required: true, message: 'Gerekli' }]}
          >
            <InputNumber
              min={1}
              max={200000}
              precision={2}
              decimalSeparator=","
              style={{ width: 140 }}
            />
          </Form.Item>
        ))}
      </Space>
      <div>
        <Button type="primary" htmlType="submit" loading={save.isPending}>
          Tarifeyi kaydet
        </Button>
      </div>
    </Form>
  );
}
