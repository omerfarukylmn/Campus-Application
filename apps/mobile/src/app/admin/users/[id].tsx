import { formatDateTimeTr, formatDateTr, Role } from '@kampus/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  BadgeCheck,
  Briefcase,
  CalendarDays,
  GraduationCap,
  LogIn,
  UserCheck,
  UserRound,
  UserX,
} from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Avatar,
  Banner,
  Button,
  Card,
  Checkbox,
  ErrorState,
  ListGroup,
  ListRow,
  Skeleton,
  TopBar,
  useSnackbar,
} from '@/components/ui';
import { ApiClientError } from '@/core/api/errors';
import { useAuth } from '@/core/auth/use-auth';
import { type AdminUser, useAdminUser, useUpdateUser } from '@/features/roles/api';
import { ReasonSheet } from '@/features/roles/reason-sheet';
import { useTheme } from '@/theme';

/** Telefonda verilebilen roller (API: ASSIGNABLE_ROLES) */
const ROLES = [Role.STUDENT, Role.STAFF, Role.MODERATOR, Role.ADMIN] as const;
/** API'deki SuspendUserDto sınırları */
const SUSPEND = { min: 5, max: 300 };

/**
 * Üye ayrıntısı — Sahibi: Üye 2 (yalnız yönetici)
 * Bilgiler, görevler, rolleri değiştirme (yeni rol verilince bildirim + e-posta gider),
 * askıya alma ve askıyı kaldırma.
 */
export default function AdminUserScreen() {
  const { t } = useTranslation();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { colors, spacing } = useTheme();
  const query = useAdminUser(id);

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar title={t('users.admin.detail')} />
      {query.isPending ? (
        <View
          accessibilityLabel={t('common.loading')}
          style={{ padding: spacing.lg, gap: spacing.md }}
        >
          <Skeleton width={72} height={72} radius={36} />
          <Skeleton width="60%" height={22} />
          <Skeleton height={160} />
        </View>
      ) : query.isError ? (
        <ErrorState
          title={
            query.error instanceof ApiClientError && query.error.status === 404
              ? t('users.profile.notFound')
              : undefined
          }
          message={query.error.message}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <Detail key={query.data.id} user={query.data} />
      )}
    </View>
  );
}

function Detail({ user }: { user: AdminUser }) {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const snackbar = useSnackbar();
  const { spacing } = useTheme();
  const { user: me } = useAuth();
  const update = useUpdateUser(user.id);
  const [roles, setRoles] = useState<Role[]>(user.roles as Role[]);
  const [suspending, setSuspending] = useState(false);
  const self = me?.id === user.id;
  const changed =
    roles.length !== user.roles.length || roles.some((role) => !user.roles.includes(role));

  const toggle = (role: Role, on: boolean) =>
    setRoles((current) => (on ? [...current, role] : current.filter((r) => r !== role)));

  const saveRoles = () => {
    if (roles.length === 0) {
      snackbar.show(t('users.admin.rolesEmpty'));
      return;
    }
    update.mutate(
      { kind: 'roles', roles },
      {
        onSuccess: (saved) => {
          setRoles(saved.roles as Role[]);
          snackbar.show(t('users.admin.rolesSaved'));
        },
        onError: (error) => snackbar.show(error.message),
      },
    );
  };

  const suspend = (reason: string) =>
    update.mutate(
      { kind: 'suspend', reason },
      {
        onSuccess: () => {
          setSuspending(false);
          snackbar.show(t('users.admin.suspendDone'));
        },
        onError: (error) => snackbar.show(error.message),
      },
    );

  const unsuspend = () =>
    update.mutate(
      { kind: 'unsuspend' },
      {
        onSuccess: () => snackbar.show(t('users.admin.unsuspended')),
        onError: (error) => snackbar.show(error.message),
      },
    );

  const department = [
    user.departmentName,
    user.classYear ? t(`profile.classYear.${user.classYear}`) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <ScrollView
      contentContainerStyle={{
        padding: spacing.lg,
        paddingBottom: insets.bottom + spacing.xl,
        gap: spacing.lg,
      }}
    >
      <View style={[styles.row, { gap: spacing.md }]}>
        <Avatar name={user.fullName} uri={user.avatarUrl} size={64} />
        <View style={[styles.flex, { gap: spacing.xs }]}>
          <AppText variant="heading" accessibilityRole="header">
            {user.fullName}
          </AppText>
          <AppText variant="caption" muted selectable>
            {user.email}
          </AppText>
          {self ? (
            <AppText variant="small" muted>
              {t('users.admin.you')}
            </AppText>
          ) : null}
        </View>
      </View>

      {user.suspendedAt ? (
        <Banner
          tone="danger"
          message={t('users.admin.suspendedBanner', {
            date: formatDateTr(user.suspendedAt),
            reason: user.suspendReason ?? '',
          })}
        />
      ) : !user.isEmailVerified ? (
        <Banner tone="warning" message={t('users.admin.unverifiedText')} />
      ) : null}

      <ListGroup>
        {department ? (
          <ListRow icon={GraduationCap} title={department} subtitle={t('users.admin.department')} />
        ) : null}
        <ListRow
          icon={LogIn}
          title={user.lastLoginAt ? formatDateTimeTr(user.lastLoginAt) : t('users.admin.never')}
          subtitle={t('users.admin.lastLogin')}
        />
        <ListRow
          icon={CalendarDays}
          title={formatDateTr(user.createdAt)}
          subtitle={t('users.admin.memberSince')}
        />
        <ListRow
          icon={UserRound}
          title={t('users.admin.viewProfile')}
          onPress={() => router.push({ pathname: '/users/[id]', params: { id: user.id } })}
        />
      </ListGroup>

      <View style={{ gap: spacing.sm }}>
        <AppText variant="label">{t('users.admin.duties')}</AppText>
        {user.duties.length > 0 ? (
          <ListGroup>
            {user.duties.map((duty) => (
              <ListRow key={duty} icon={Briefcase} tone="tertiary" title={duty} />
            ))}
          </ListGroup>
        ) : (
          <AppText muted>{t('users.admin.noDuties')}</AppText>
        )}
        <AppText variant="caption" muted>
          {t('users.admin.dutiesHint')}
        </AppText>
      </View>

      <View style={{ gap: spacing.sm }}>
        <AppText variant="label">{t('users.admin.roles')}</AppText>
        <Card>
          <View style={{ gap: spacing.md }}>
            {ROLES.map((role) => (
              <Checkbox
                key={role}
                checked={roles.includes(role)}
                onChange={(on) => toggle(role, on)}
              >
                <View style={styles.flex}>
                  <AppText variant="label">{t(`roles.names.${role}`)}</AppText>
                  <AppText variant="caption" muted>
                    {t(`roles.descriptions.${role}`)}
                  </AppText>
                </View>
              </Checkbox>
            ))}
          </View>
        </Card>
        <AppText variant="caption" muted>
          {t('users.admin.rolesHint')}
        </AppText>
        <Button
          fullWidth
          icon={BadgeCheck}
          label={t('users.admin.saveRoles')}
          disabled={!changed}
          loading={update.isPending && update.variables?.kind === 'roles'}
          onPress={saveRoles}
        />
      </View>

      {self ? null : user.suspendedAt ? (
        <Button
          fullWidth
          variant="tonal"
          icon={UserCheck}
          label={t('users.admin.unsuspend')}
          loading={update.isPending && update.variables?.kind === 'unsuspend'}
          onPress={unsuspend}
        />
      ) : (
        <Button
          fullWidth
          variant="danger"
          icon={UserX}
          label={t('users.admin.suspend')}
          onPress={() => setSuspending(true)}
        />
      )}

      <ReasonSheet
        visible={suspending}
        onClose={() => setSuspending(false)}
        onSubmit={suspend}
        title={t('users.admin.suspendTitle')}
        intro={t('users.admin.suspendIntro')}
        label={t('users.admin.reason')}
        placeholder={t('users.admin.reasonPlaceholder')}
        errorText="users.admin.reasonError"
        confirmLabel={t('users.admin.suspend')}
        cancelLabel={t('users.admin.cancel')}
        min={SUSPEND.min}
        max={SUSPEND.max}
        loading={update.isPending}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
});
