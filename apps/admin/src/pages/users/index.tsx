import { Card, Tabs, Typography } from 'antd';
import { DepartmentsTab } from './departments-tab';
import { UsersTab } from './users-tab';

/** Kullanıcılar ve roller — Sahibi: Üye 2 */
export default function UsersPage() {
  return (
    <Card>
      <Typography.Title level={3} style={{ marginTop: 0 }}>
        Kullanıcılar ve roller
      </Typography.Title>
      <Tabs
        items={[
          { key: 'users', label: 'Kullanıcılar', children: <UsersTab /> },
          { key: 'departments', label: 'Bölümler', children: <DepartmentsTab /> },
        ]}
      />
    </Card>
  );
}
