import { LogoutOutlined } from '@ant-design/icons';
import { Badge, Button, Layout, Menu, Space, Spin, Typography } from 'antd';
import { Suspense } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../core/api-client';
import { clearToken, getRefreshToken, getUser } from '../core/auth';
import { useMenuBadges } from './menu-badges';
import { visibleNavItems } from './navigation';

/** Panel iskeleti: sol menü + içerik alanı. Sahibi: Üye 1 */
export function AdminLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const user = getUser();
  const items = visibleNavItems(user?.roles ?? []);
  const badges = useMenuBadges();

  const signOut = () => {
    const refreshToken = getRefreshToken();
    if (refreshToken) void api.post('/auth/logout', { refreshToken }).catch(() => undefined);
    clearToken();
    navigate('/login');
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Layout.Sider breakpoint="lg" collapsedWidth={0} width={240} theme="light">
        <div style={{ padding: '16px 24px' }}>
          <Typography.Title level={4} style={{ margin: 0 }}>
            Kampüs Cepte
          </Typography.Title>
          <Typography.Text type="secondary">Yönetim paneli</Typography.Text>
        </div>
        <Menu
          mode="inline"
          selectedKeys={[pathname]}
          items={items.map((item) => ({
            key: item.path,
            icon: item.icon,
            label: badges[item.path] ? (
              <Space size={8}>
                {item.label}
                <Badge count={badges[item.path]} size="small" />
              </Space>
            ) : (
              item.label
            ),
          }))}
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
          <Space>
            {user ? <Typography.Text type="secondary">{user.fullName}</Typography.Text> : null}
            <Button icon={<LogoutOutlined />} onClick={signOut}>
              Çıkış
            </Button>
          </Space>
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
