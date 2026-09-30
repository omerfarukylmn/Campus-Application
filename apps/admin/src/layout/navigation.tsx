import {
  ApartmentOutlined,
  CheckCircleOutlined,
  CoffeeOutlined,
  CompassOutlined,
  DashboardOutlined,
  EnvironmentOutlined,
  FileSearchOutlined,
  HomeOutlined,
  LinkOutlined,
  NotificationOutlined,
  SafetyOutlined,
  SendOutlined,
  ShopOutlined,
  TagsOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { type ComponentType, type LazyExoticComponent, lazy, type ReactNode } from 'react';

export interface NavItem {
  path: string;
  label: string;
  owner: string;
  icon: ReactNode;
  page: LazyExoticComponent<ComponentType>;
}

/**
 * Panelin bütün sayfaları — Sahibi: Üye 1
 * Menü ve rotalar bu listeden üretilir. Her modülün sayfası BURADA ÖNCEDEN KAYITLIDIR; bu dosyayı
 * değiştirmeyin, kendi src/pages/<modul>/index.tsx dosyanızı doldurun. Yeni sayfa için Üye 1'e talep açın.
 */
export const NAV_ITEMS: NavItem[] = [
  {
    path: '/',
    label: 'Gösterge paneli',
    owner: 'Üye 1',
    icon: <DashboardOutlined />,
    page: lazy(() => import('../pages/dashboard')),
  },
  {
    path: '/approvals',
    label: 'Onay kuyruğu',
    owner: 'Üye 3',
    icon: <CheckCircleOutlined />,
    page: lazy(() => import('../pages/approvals')),
  },
  {
    path: '/users',
    label: 'Kullanıcılar ve roller',
    owner: 'Üye 2',
    icon: <TeamOutlined />,
    page: lazy(() => import('../pages/users')),
  },
  {
    path: '/communities',
    label: 'Topluluklar',
    owner: 'Üye 3',
    icon: <ApartmentOutlined />,
    page: lazy(() => import('../pages/communities')),
  },
  {
    path: '/menu',
    label: 'Yemekhane menüsü',
    owner: 'Üye 5',
    icon: <CoffeeOutlined />,
    page: lazy(() => import('../pages/menu')),
  },
  {
    path: '/links',
    label: 'Önemli linkler',
    owner: 'Üye 1',
    icon: <LinkOutlined />,
    page: lazy(() => import('../pages/links')),
  },
  {
    path: '/announcements',
    label: 'Duyurular',
    owner: 'Üye 1',
    icon: <NotificationOutlined />,
    page: lazy(() => import('../pages/announcements')),
  },
  {
    path: '/places',
    label: 'Harita noktaları',
    owner: 'Üye 4',
    icon: <EnvironmentOutlined />,
    page: lazy(() => import('../pages/places')),
  },
  {
    path: '/tours',
    label: 'Turlar',
    owner: 'Üye 4',
    icon: <CompassOutlined />,
    page: lazy(() => import('../pages/tours')),
  },
  {
    path: '/dorms',
    label: 'Yurtlar',
    owner: 'Üye 6',
    icon: <HomeOutlined />,
    page: lazy(() => import('../pages/dorms')),
  },
  {
    path: '/campaigns',
    label: 'İşletmeler ve kampanyalar',
    owner: 'Üye 5',
    icon: <TagsOutlined />,
    page: lazy(() => import('../pages/campaigns')),
  },
  {
    path: '/listings',
    label: 'İlanlar',
    owner: 'Üye 5',
    icon: <ShopOutlined />,
    page: lazy(() => import('../pages/listings')),
  },
  {
    path: '/moderation',
    label: 'Moderasyon',
    owner: 'Üye 6',
    icon: <SafetyOutlined />,
    page: lazy(() => import('../pages/moderation')),
  },
  {
    path: '/notifications',
    label: 'Bildirim gönder',
    owner: 'Üye 3',
    icon: <SendOutlined />,
    page: lazy(() => import('../pages/notifications')),
  },
  {
    path: '/audit-logs',
    label: 'İşlem kayıtları',
    owner: 'Üye 2',
    icon: <FileSearchOutlined />,
    page: lazy(() => import('../pages/audit-logs')),
  },
];
