import { Badge, Card, Space, Tabs, Typography } from 'antd';
import { useOpenReportCount } from './api';
import { CommentsTab } from './comments-tab';
import { ReportsTab } from './reports-tab';

/**
 * Moderasyon — Sahibi: Üye 6
 * Şikayetler: aynı içeriğe gelen şikayetler tek satırda; içeriği kaldır, sorun yok, geri al.
 * Yorumlar: bütün yorumlarda arama ve doğrudan kaldırma. İlan şikayetleri listings modülüyle gelir.
 */
export default function ModerationPage() {
  const openCount = useOpenReportCount();
  return (
    <Card>
      <Typography.Title level={3} style={{ marginTop: 0 }}>
        Moderasyon
      </Typography.Title>
      <Tabs
        destroyOnHidden
        items={[
          {
            key: 'reports',
            label: (
              <Space>
                Şikayetler
                <Badge count={openCount.data ?? 0} />
              </Space>
            ),
            children: <ReportsTab />,
          },
          { key: 'comments', label: 'Yorumlar', children: <CommentsTab /> },
        ]}
      />
    </Card>
  );
}
