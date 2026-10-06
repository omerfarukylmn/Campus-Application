import { Card, Tabs, Typography } from 'antd';
import { BusinessesTab } from './businesses-tab';
import { CampaignsTable } from './campaigns-table';

/**
 * İşletmeler ve kampanyalar — Sahibi: Üye 5
 * İşletme ekle/düzenle ve sahip ata; bütün kampanyalar (onay bekleyenler ayrıca Onay kuyruğunda).
 */
export default function CampaignsPage() {
  return (
    <Card>
      <Typography.Title level={3} style={{ marginTop: 0 }}>
        İşletmeler ve kampanyalar
      </Typography.Title>
      <Tabs
        destroyOnHidden
        items={[
          { key: 'businesses', label: 'İşletmeler', children: <BusinessesTab /> },
          {
            key: 'campaigns',
            label: 'Kampanyalar',
            children: <CampaignsTable defaultStatus="ALL" businessFilter />,
          },
        ]}
      />
    </Card>
  );
}
