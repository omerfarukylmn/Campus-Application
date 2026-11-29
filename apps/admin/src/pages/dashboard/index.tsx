import {
  CalendarOutlined,
  CheckCircleOutlined,
  FileSearchOutlined,
  HomeOutlined,
  MobileOutlined,
  NotificationOutlined,
  SafetyOutlined,
  SendOutlined,
  ShopOutlined,
  TagsOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { formatDateTr, formatRelativeTr, Role } from '@kampus/shared';
import { Alert, Button, Card, Col, Flex, Row, Skeleton, Statistic, theme, Typography } from 'antd';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { errorMessage } from '../../core/api-client';
import { getUser } from '../../core/auth';
import { usePendingEventCount } from '../approvals/api';
import { useAuditLogs } from '../audit-logs/api';
import { auditActionLabel } from '../audit-logs/labels';
import { usePendingCampaignCount } from '../campaigns/api';
import { usePendingDormRevisionCount } from '../dorms/api';
import { useAdminListings } from '../listings/api';
import { useOpenReportCount } from '../moderation/api';
import { useNotificationStats } from '../notifications/api';
import { useAdminUsers } from '../users/api';

const RECENT_LIMIT = 8;

/**
 * Gösterge paneli — Sahibi: Üye 1
 * Bekleyen işler (onaylar, şikayetler) yönetici ve moderatöre; genel sayılar, son işlemler ve
 * kısayollar yalnızca yöneticiye görünür. Sayılar modüllerin kendi admin uçlarından gelir
 * (limit=1 → meta.total), ayrıca bir uç yoktur.
 */
export default function DashboardPage() {
  const user = getUser();
  const isAdmin = user?.roles.includes(Role.ADMIN) ?? false;
  const firstName = user?.fullName.split(' ')[0] ?? '';

  return (
    <Flex vertical gap={16}>
      <div>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Merhaba{firstName ? `, ${firstName}` : ''}
        </Typography.Title>
        <Typography.Text type="secondary">{formatDateTr(new Date().toISOString())}</Typography.Text>
      </div>

      <PendingWork />

      {isAdmin ? (
        <>
          <AdminOverview />
          <Row gutter={[16, 16]}>
            <Col xs={24} lg={16}>
              <RecentActivity />
            </Col>
            <Col xs={24} lg={8}>
              <Shortcuts />
            </Col>
          </Row>
        </>
      ) : (
        <ListingsOverview />
      )}
    </Flex>
  );
}

interface CountQuery {
  data: number | undefined;
  isPending: boolean;
  isError: boolean;
}

/** Onay ve şikayet bekleyen işler; sayıya tıklayınca ilgili sayfaya gider */
function PendingWork() {
  const events = usePendingEventCount();
  const campaigns = usePendingCampaignCount();
  const dorms = usePendingDormRevisionCount();
  const reports = useOpenReportCount();
  const queries = [events, campaigns, dorms, reports];
  const loaded = queries.every((q) => !q.isPending);
  const total = queries.reduce((sum, q) => sum + (q.data ?? 0), 0);

  return (
    <Card
      title="Bekleyen işler"
      extra={
        loaded && total === 0 ? (
          <Typography.Text type="success">
            <CheckCircleOutlined /> Hepsi tamam
          </Typography.Text>
        ) : null
      }
    >
      <Row gutter={[16, 16]}>
        <PendingTile
          title="Etkinlik onayı"
          icon={<CalendarOutlined />}
          query={events}
          to="/approvals"
        />
        <PendingTile
          title="Kampanya onayı"
          icon={<TagsOutlined />}
          query={campaigns}
          to="/approvals"
        />
        <PendingTile
          title="Yurt güncellemesi"
          icon={<HomeOutlined />}
          query={dorms}
          to="/approvals"
        />
        <PendingTile
          title="Açık şikayet"
          icon={<SafetyOutlined />}
          query={reports}
          to="/moderation"
        />
      </Row>
    </Card>
  );
}

function PendingTile({
  title,
  icon,
  query,
  to,
}: {
  title: string;
  icon: ReactNode;
  query: CountQuery;
  to: string;
}) {
  const navigate = useNavigate();
  const { token } = theme.useToken();
  const count = query.data ?? 0;
  return (
    <Col xs={12} md={6}>
      <Card
        size="small"
        hoverable
        onClick={() => navigate(to)}
        style={{ cursor: 'pointer', height: '100%' }}
      >
        <Statistic
          title={title}
          value={query.isError ? '—' : count}
          prefix={icon}
          loading={query.isPending}
          styles={{ content: { color: count > 0 ? token.colorWarning : undefined } }}
        />
      </Card>
    </Col>
  );
}

/** Yöneticinin genel sayıları */
function AdminOverview() {
  const users = useAdminUsers({ page: 1, limit: 1 });
  const listings = useAdminListings({ page: 1, limit: 1, status: 'ACTIVE' });
  const stats = useNotificationStats();
  return (
    <Row gutter={[16, 16]}>
      <OverviewTile
        title="Kullanıcı"
        icon={<TeamOutlined />}
        value={users.data?.meta.total}
        loading={users.isPending}
        error={users.isError}
      />
      <OverviewTile
        title="Yayındaki ilan"
        icon={<ShopOutlined />}
        value={listings.data?.meta.total}
        loading={listings.isPending}
        error={listings.isError}
      />
      <OverviewTile
        title="Bildirim alan kullanıcı"
        icon={<MobileOutlined />}
        value={stats.data?.usersWithDevices}
        loading={stats.isPending}
        error={stats.isError}
      />
      <OverviewTile
        title="Son 7 günde bildirim"
        icon={<NotificationOutlined />}
        value={stats.data?.sentLast7Days}
        loading={stats.isPending}
        error={stats.isError}
      />
    </Row>
  );
}

/** Moderatör yalnızca ilan sayısını görür (kullanıcı ve bildirim uçları yöneticiye açık) */
function ListingsOverview() {
  const listings = useAdminListings({ page: 1, limit: 1, status: 'ACTIVE' });
  return (
    <Row gutter={[16, 16]}>
      <OverviewTile
        title="Yayındaki ilan"
        icon={<ShopOutlined />}
        value={listings.data?.meta.total}
        loading={listings.isPending}
        error={listings.isError}
      />
    </Row>
  );
}

function OverviewTile({
  title,
  icon,
  value,
  loading,
  error,
}: {
  title: string;
  icon: ReactNode;
  value: number | undefined;
  loading: boolean;
  error: boolean;
}) {
  return (
    <Col xs={12} md={6}>
      <Card size="small" style={{ height: '100%' }}>
        <Statistic
          title={title}
          value={error ? '—' : (value ?? 0)}
          prefix={icon}
          loading={loading}
        />
      </Card>
    </Col>
  );
}

/** Son işlem kayıtları (onay, silme, rol değişikliği…) */
function RecentActivity() {
  const navigate = useNavigate();
  const query = useAuditLogs({ page: 1, limit: RECENT_LIMIT });
  const renderBody = () => {
    if (query.isPending) return <Skeleton active paragraph={{ rows: 5 }} title={false} />;
    if (query.isError) return <Alert type="error" showIcon title={errorMessage(query.error)} />;
    if (query.data.data.length === 0) {
      return <Typography.Text type="secondary">Henüz işlem kaydı yok.</Typography.Text>;
    }
    return (
      <Flex vertical gap={12}>
        {query.data.data.map((log) => (
          <Flex key={log.id} justify="space-between" gap={12} align="baseline">
            <div style={{ minWidth: 0 }}>
              <Typography.Text strong>{auditActionLabel(log.action)}</Typography.Text>
              <br />
              <Typography.Text type="secondary">{log.actor?.fullName ?? 'Sistem'}</Typography.Text>
            </div>
            <Typography.Text type="secondary" style={{ whiteSpace: 'nowrap' }}>
              {formatRelativeTr(log.createdAt)}
            </Typography.Text>
          </Flex>
        ))}
      </Flex>
    );
  };
  return (
    <Card
      title="Son işlemler"
      style={{ height: '100%' }}
      extra={
        <Button type="link" icon={<FileSearchOutlined />} onClick={() => navigate('/audit-logs')}>
          Tümü
        </Button>
      }
    >
      {renderBody()}
    </Card>
  );
}

const SHORTCUTS: { label: string; to: string; icon: ReactNode }[] = [
  { label: 'Duyuru ekle', to: '/announcements', icon: <NotificationOutlined /> },
  { label: 'Bildirim gönder', to: '/notifications', icon: <SendOutlined /> },
  { label: 'Yemekhane menüsü', to: '/menu', icon: <CalendarOutlined /> },
  { label: 'Kullanıcılar ve roller', to: '/users', icon: <TeamOutlined /> },
];

function Shortcuts() {
  const navigate = useNavigate();
  return (
    <Card title="Kısayollar" style={{ height: '100%' }}>
      <Flex vertical gap={8}>
        {SHORTCUTS.map((item) => (
          <Button
            key={item.to}
            block
            icon={item.icon}
            style={{ justifyContent: 'flex-start' }}
            onClick={() => navigate(item.to)}
          >
            {item.label}
          </Button>
        ))}
      </Flex>
    </Card>
  );
}
