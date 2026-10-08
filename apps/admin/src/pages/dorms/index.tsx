import { Badge, Card, Space, Tabs, Typography } from 'antd';
import { usePendingDormRevisionCount } from './api';
import { DormsTab } from './dorms-tab';
import { RevisionsTable } from './revisions-table';
import { TariffForm } from './tariff-form';

/**
 * Yurtlar — Sahibi: Üye 6
 * Yurtlar (ekle/düzenle, oda tipleri ve fiyatlar, yetkililer), yurt yetkililerinin güncelleme
 * talepleri (onay kuyruğunda da var) ve bütün KYK yurtlarına uygulanan ücret tarifesi.
 */
export default function DormsPage() {
  const pending = usePendingDormRevisionCount();
  return (
    <Card>
      <Typography.Title level={3} style={{ marginTop: 0 }}>
        Yurtlar
      </Typography.Title>
      <Tabs
        destroyOnHidden
        items={[
          { key: 'dorms', label: 'Yurtlar', children: <DormsTab /> },
          {
            key: 'revisions',
            label: (
              <Space>
                Güncelleme talepleri
                <Badge count={pending.data ?? 0} />
              </Space>
            ),
            children: <RevisionsTable />,
          },
          { key: 'tariff', label: 'KYK tarifesi', children: <TariffForm /> },
        ]}
      />
    </Card>
  );
}
