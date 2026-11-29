import type { Role } from '@kampus/shared';
import {
  Alert,
  App,
  Button,
  Checkbox,
  Descriptions,
  Divider,
  Drawer,
  Form,
  Input,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd';
import { useState } from 'react';
import { errorMessage } from '../../core/api-client';
import { getUser } from '../../core/auth';
import {
  type UserAdmin,
  type UserFilters,
  type UserStatus,
  useAdminUsers,
  useSetRoles,
  useSuspendUser,
  useUnsuspendUser,
} from './api';
import {
  ASSIGNABLE_ROLES,
  CLASS_YEAR_LABELS,
  formatDate,
  ROLE_COLORS,
  ROLE_LABELS,
} from './labels';

const PAGE_SIZE = 20;

function StatusTag({ user }: { user: UserAdmin }) {
  if (user.suspendedAt) return <Tag color="red">Askıda</Tag>;
  if (!user.isEmailVerified) return <Tag color="gold">Doğrulanmamış</Tag>;
  return <Tag color="green">Aktif</Tag>;
}

/** Kullanıcı listesi: ad/e-posta araması, rol ve durum filtresi; satıra tıklayınca roller ve askıya alma */
export function UsersTab() {
  const [filters, setFilters] = useState<UserFilters>({ page: 1, limit: PAGE_SIZE });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { data, isFetching, error } = useAdminUsers(filters);
  const selected = data?.data.find((u) => u.id === selectedId) ?? null;

  return (
    <>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input.Search
          allowClear
          placeholder="Ad veya e-posta ara"
          style={{ width: 280 }}
          onSearch={(search) => setFilters((f) => ({ ...f, page: 1, search: search || undefined }))}
        />
        <Select<Role>
          allowClear
          placeholder="Rol"
          style={{ width: 200 }}
          options={ASSIGNABLE_ROLES.map((role) => ({ value: role, label: ROLE_LABELS[role] }))}
          onChange={(role) => setFilters((f) => ({ ...f, page: 1, role }))}
        />
        <Select<UserStatus>
          allowClear
          placeholder="Durum"
          style={{ width: 180 }}
          options={[
            { value: 'active', label: 'Aktif' },
            { value: 'unverified', label: 'Doğrulanmamış' },
            { value: 'suspended', label: 'Askıda' },
          ]}
          onChange={(status) => setFilters((f) => ({ ...f, page: 1, status }))}
        />
      </Space>

      {error ? (
        <Alert type="error" showIcon title={errorMessage(error)} style={{ marginBottom: 16 }} />
      ) : null}

      <Table<UserAdmin>
        rowKey="id"
        loading={isFetching}
        dataSource={data?.data ?? []}
        onRow={(record) => ({
          onClick: () => setSelectedId(record.id),
          style: { cursor: 'pointer' },
        })}
        pagination={{
          current: filters.page,
          pageSize: PAGE_SIZE,
          total: data?.meta.total ?? 0,
          showSizeChanger: false,
          onChange: (page) => setFilters((f) => ({ ...f, page })),
        }}
        columns={[
          { title: 'Ad soyad', dataIndex: 'fullName' },
          { title: 'E-posta', dataIndex: 'email', ellipsis: true },
          {
            title: 'Roller ve görevler',
            dataIndex: 'roles',
            render: (roles: Role[], user) => (
              <>
                {roles.map((role) => (
                  <Tag key={role} color={ROLE_COLORS[role]}>
                    {ROLE_LABELS[role]}
                  </Tag>
                ))}
                {user.duties.length > 0 ? (
                  <Tag color="blue" title={user.duties.join('\n')}>
                    {user.duties.length} görev
                  </Tag>
                ) : null}
              </>
            ),
          },
          { title: 'Bölüm', dataIndex: 'departmentName', render: (v: string | null) => v ?? '—' },
          { title: 'Durum', width: 140, render: (_: unknown, user) => <StatusTag user={user} /> },
          { title: 'Son giriş', dataIndex: 'lastLoginAt', width: 170, render: formatDate },
        ]}
      />

      <Drawer
        title={selected?.fullName}
        open={selected !== null}
        onClose={() => setSelectedId(null)}
        size="large"
        destroyOnHidden
      >
        {selected ? <UserDetail user={selected} /> : null}
      </Drawer>
    </>
  );
}

function UserDetail({ user }: { user: UserAdmin }) {
  const { message } = App.useApp();
  const me = getUser();
  const [roles, setRoles] = useState<Role[]>(user.roles);
  const [reason, setReason] = useState('');
  const setUserRoles = useSetRoles();
  const suspend = useSuspendUser();
  const unsuspend = useUnsuspendUser();
  const isMe = me?.id === user.id;
  const changed = [...roles].sort().join() !== [...user.roles].sort().join();

  const run = async (action: () => Promise<unknown>, done: string) => {
    try {
      await action();
      message.success(done);
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  return (
    <>
      <Descriptions column={1} size="small" bordered>
        <Descriptions.Item label="E-posta">{user.email}</Descriptions.Item>
        <Descriptions.Item label="Durum">
          <StatusTag user={user} />
        </Descriptions.Item>
        <Descriptions.Item label="Bölüm">{user.departmentName ?? '—'}</Descriptions.Item>
        <Descriptions.Item label="Sınıf">
          {user.classYear ? (CLASS_YEAR_LABELS[user.classYear] ?? user.classYear) : '—'}
        </Descriptions.Item>
        <Descriptions.Item label="Görevler">
          {user.duties.length > 0 ? user.duties.join(', ') : '—'}
        </Descriptions.Item>
        <Descriptions.Item label="Kayıt">{formatDate(user.createdAt)}</Descriptions.Item>
        <Descriptions.Item label="Son giriş">{formatDate(user.lastLoginAt)}</Descriptions.Item>
        {user.suspendedAt ? (
          <Descriptions.Item label="Askı gerekçesi">{user.suspendReason}</Descriptions.Item>
        ) : null}
      </Descriptions>

      <Divider titlePlacement="start">Roller</Divider>
      <Typography.Paragraph type="secondary">
        Değişiklik kullanıcının bir sonraki oturum yenilemesinde (en geç 15 dakika) geçerli olur;
        yeni rol verilen kişiye bildirim ve e-posta gider. Topluluk, işletme ve yurt yöneticiliği
        rol değil görevdir: Topluluklar, İşletmeler ve Yurtlar sayfalarından atanır.
      </Typography.Paragraph>
      <Checkbox.Group
        value={roles}
        onChange={(value) => setRoles(value as Role[])}
        options={ASSIGNABLE_ROLES.map((role) => ({
          value: role,
          label: ROLE_LABELS[role],
          disabled: isMe && role === 'ADMIN',
        }))}
        style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
      />
      <Button
        type="primary"
        style={{ marginTop: 16 }}
        disabled={!changed || roles.length === 0}
        loading={setUserRoles.isPending}
        onClick={() =>
          run(() => setUserRoles.mutateAsync({ id: user.id, roles }), 'Roller kaydedildi')
        }
      >
        Rolleri kaydet
      </Button>

      <Divider titlePlacement="start">Hesap</Divider>
      {user.suspendedAt ? (
        <Button
          loading={unsuspend.isPending}
          onClick={() => run(() => unsuspend.mutateAsync(user.id), 'Askı kaldırıldı')}
        >
          Askıyı kaldır
        </Button>
      ) : isMe ? (
        <Typography.Text type="secondary">Kendi hesabını askıya alamazsın.</Typography.Text>
      ) : (
        <Form layout="vertical">
          <Form.Item
            label="Askıya alma gerekçesi"
            required
            help="Kullanıcı tüm cihazlardan çıkarılır ve giriş yapamaz."
          >
            <Input.TextArea
              rows={3}
              maxLength={300}
              showCount
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </Form.Item>
          <Button
            danger
            disabled={reason.trim().length < 5}
            loading={suspend.isPending}
            onClick={() =>
              run(
                () => suspend.mutateAsync({ id: user.id, reason: reason.trim() }),
                'Hesap askıya alındı',
              )
            }
          >
            Askıya al
          </Button>
        </Form>
      )}
    </>
  );
}
