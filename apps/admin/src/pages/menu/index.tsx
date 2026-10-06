import { Card, Tabs, Typography } from 'antd';
import { DishesTab } from './dishes-tab';
import { SettingsTab } from './settings-tab';
import { WeekTab } from './week-tab';

/**
 * Yemekhane menüsü — Sahibi: Üye 5
 * Haftalık menü (günü düzenle, kapalı gün, hafta kopyala, CSV ile yükle), yemek kataloğu,
 * fiyat ve öğün saatleri. Öğle menüsü her gün 10:30'da bildirim olarak gider.
 */
export default function MenuPage() {
  return (
    <Card>
      <Typography.Title level={3} style={{ marginTop: 0 }}>
        Yemekhane menüsü
      </Typography.Title>
      <Tabs
        destroyOnHidden
        items={[
          { key: 'week', label: 'Haftalık menü', children: <WeekTab /> },
          { key: 'dishes', label: 'Yemekler', children: <DishesTab /> },
          { key: 'settings', label: 'Fiyat ve saatler', children: <SettingsTab /> },
        ]}
      />
    </Card>
  );
}
