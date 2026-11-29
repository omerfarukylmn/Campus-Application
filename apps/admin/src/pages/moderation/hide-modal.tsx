import { REPORT_RULES } from '@kampus/shared';
import { Input, Modal, Select, Space, Typography } from 'antd';
import { useState } from 'react';
import { HIDE_REASON_PRESETS } from './labels';

/** İçeriği kaldırma gerekçesi: hazır metinlerden seçilir veya yazılır; yazara bildirimle gider */
export function HideModal({
  open,
  loading,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  loading: boolean;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  const valid = reason.trim().length >= REPORT_RULES.REASON_MIN;
  return (
    <Modal
      title="İçeriği kaldır"
      open={open}
      okText="Kaldır"
      okButtonProps={{ danger: true, disabled: !valid }}
      confirmLoading={loading}
      cancelText="Vazgeç"
      onCancel={onCancel}
      onOk={() => onConfirm(reason.trim())}
      afterClose={() => setReason('')}
      destroyOnHidden
    >
      <Space orientation="vertical" style={{ width: '100%' }}>
        <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
          İçerik yayından kalkar. Gerekçe yazara bildirimle gider; şikayet edenlere sonuç
          bildirilir.
        </Typography.Paragraph>
        <Select
          placeholder="Hazır gerekçe seç"
          style={{ width: '100%' }}
          options={HIDE_REASON_PRESETS.map((text) => ({ value: text, label: text }))}
          onChange={(value: string) => setReason(value)}
          value={HIDE_REASON_PRESETS.includes(reason) ? reason : undefined}
        />
        <Input.TextArea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          autoSize={{ minRows: 3, maxRows: 6 }}
          showCount
          maxLength={REPORT_RULES.REASON_MAX}
          placeholder={`En az ${REPORT_RULES.REASON_MIN} karakter`}
          style={{ marginBottom: 16 }}
        />
      </Space>
    </Modal>
  );
}
