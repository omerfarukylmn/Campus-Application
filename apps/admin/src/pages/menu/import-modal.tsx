import { Alert, App, Modal, Typography, Upload } from 'antd';
import { Input } from 'antd';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import { errorMessage } from '../../core/api-client';
import { useImportMenu } from './api';

const EXAMPLE = `Tarih;Öğün;Yemekler
23.11.2026;Öğle;Mercimek çorbası;Etli kuru fasulye;Pirinç pilavı;Ayran
23.11.2026;Akşam;Ezogelin çorbası;Tavuk sote;Bulgur pilavı;Sütlaç`;

/** API'nin satır satır döndürdüğü CSV hataları */
function lineErrors(error: unknown): string[] {
  if (!isAxiosError(error)) return [];
  const details: unknown = error.response?.data?.error?.details;
  if (!Array.isArray(details)) return [];
  return details
    .filter((d): d is { line: number; message: string } => typeof d?.line === 'number')
    .map((d) => `${d.line}. satır: ${d.message}`);
}

/**
 * CSV / Excel'den menü yükleme. Excel'de "CSV (noktalı virgülle ayrılmış)" olarak kaydedilen dosya
 * seçilebilir veya satırlar yapıştırılabilir. Bir satır bile hatalıysa hiçbir şey kaydedilmez.
 */
export function ImportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { message } = App.useApp();
  const [csv, setCsv] = useState('');
  const importMenu = useImportMenu();
  const errors = lineErrors(importMenu.error);

  const close = () => {
    importMenu.reset();
    setCsv('');
    onClose();
  };

  const submit = async () => {
    try {
      const result = await importMenu.mutateAsync(csv);
      message.success(
        `${result.days} gün, ${result.meals} öğün yüklendi` +
          (result.createdDishes.length
            ? `; ${result.createdDishes.length} yeni yemek eklendi`
            : ''),
      );
      close();
    } catch {
      // Hata modalda gösterilir
    }
  };

  return (
    <Modal
      title="CSV ile menü yükle"
      open={open}
      onCancel={close}
      okText="Yükle"
      cancelText="Vazgeç"
      okButtonProps={{ disabled: csv.trim().length === 0 }}
      confirmLoading={importMenu.isPending}
      onOk={submit}
      width={720}
      destroyOnHidden
    >
      <Typography.Paragraph type="secondary">
        Her satır: <Typography.Text code>tarih;öğün;yemek1;yemek2;…</Typography.Text> Tarih
        23.11.2026 veya 2026-11-23, öğün Öğle ya da Akşam. Yüklenen günlerin eski menüsü silinir;
        katalogda olmayan yemekler türü adından tahmin edilerek eklenir.
      </Typography.Paragraph>
      <Upload
        accept=".csv,.txt"
        maxCount={1}
        showUploadList={false}
        beforeUpload={async (file) => {
          setCsv(await file.text());
          return false;
        }}
      >
        <Typography.Link>Dosya seç…</Typography.Link>
      </Upload>
      <Input.TextArea
        value={csv}
        onChange={(e) => setCsv(e.target.value)}
        placeholder={EXAMPLE}
        autoSize={{ minRows: 8, maxRows: 16 }}
        style={{ marginTop: 12, fontFamily: 'monospace' }}
      />
      {importMenu.isError ? (
        <Alert
          type="error"
          showIcon
          style={{ marginTop: 12 }}
          title={errorMessage(importMenu.error)}
          description={
            errors.length ? (
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {errors.slice(0, 10).map((line) => (
                  <li key={line}>{line}</li>
                ))}
                {errors.length > 10 ? <li>… ve {errors.length - 10} satır daha</li> : null}
              </ul>
            ) : undefined
          }
        />
      ) : null}
    </Modal>
  );
}
