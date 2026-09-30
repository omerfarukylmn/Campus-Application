import { LogoutOutlined } from '@ant-design/icons';
import { Button, Layout, Menu, Spin, Typography } from 'antd';
import { Suspense } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { clearToken } from '../core/auth';
import { NAV_ITEMS } from './navigation';

/** Panel iskeleti: sol menü + içerik alanı. Sahibi: Üye 1 */
export function AdminLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const signOut = () => {
    clearToken();
    navigate('/login');
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Layout.Sider breakpoint="lg" collapsedWidth={0} width={240} theme="light">
        <Typography.Title level={4} style={{ padding: '16px 24px', margin: 0 }}>
          Kampüs Paneli
        </Typography.Title>
        <Menu
          mode="inline"
          selectedKeys={[pathname]}
          items={NAV_ITEMS.map((item) => ({ key: item.path, icon: item.icon, label: item.label }))}
          onClick={({ key }) => navigate(key)}
        />
      </Layout.Sider>
      <Layout>
        <Layout.Header
          style={{
            background: 'transparent',
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
          }}
        >
          <Button icon={<LogoutOutlined />} onClick={signOut}>
            Çıkış
          </Button>
        </Layout.Header>
        <Layout.Content style={{ padding: 24 }}>
          <Suspense fallback={<Spin />}>
            <Outlet />
          </Suspense>
        </Layout.Content>
      </Layout>
    </Layout>
  );
}
