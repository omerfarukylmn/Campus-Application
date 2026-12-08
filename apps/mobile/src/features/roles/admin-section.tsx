import { Role } from '@kampus/shared';
import { useRouter } from 'expo-router';
import { CalendarRange, ClipboardCheck, Flag, Megaphone, Users } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { AppText, Badge, ListGroup, ListRow } from '@/components/ui';
import { useAuth } from '@/core/auth/use-auth';
import { useTheme } from '@/theme';
import { useAdminCounts } from './api';

/**
 * Profilde "Yönetim" bölümü — Sahibi: Üye 2
 * Moderatör: onay bekleyenler ve şikayetler. Yönetici ayrıca duyuruları ve üyeleri yönetir.
 * Sayılar dakikada bir tazelenir; bekleyen iş varsa satırda sayı rozeti çıkar.
 */
export function AdminSection() {
  const { t } = useTranslation();
  const router = useRouter();
  const { spacing } = useTheme();
  const { hasRole } = useAuth();
  const reviewer = hasRole(Role.MODERATOR);
  const admin = hasRole(Role.ADMIN);
  const counts = useAdminCounts(reviewer);
  if (!reviewer) return null;

  const count = (n: number) => (n > 0 ? <Badge label={String(n)} tone="warning" /> : undefined);

  return (
    <View style={{ gap: spacing.sm, paddingHorizontal: spacing.lg }}>
      <AppText
        variant="small"
        muted
        accessibilityRole="header"
        style={{ letterSpacing: 0.8, paddingHorizontal: spacing.xs }}
      >
        {t('roles.admin.section').toLocaleUpperCase('tr-TR')}
      </AppText>
      <ListGroup>
        <ListRow
          icon={ClipboardCheck}
          tone={counts.approvals > 0 ? 'warning' : 'neutral'}
          title={t('roles.admin.approvals')}
          subtitle={
            counts.approvals > 0
              ? t('roles.admin.approvalsCount', { count: counts.approvals })
              : t('roles.admin.none')
          }
          trailing={count(counts.approvals)}
          onPress={() => router.push('/admin/approvals')}
        />
        <ListRow
          icon={Flag}
          tone={counts.reports > 0 ? 'danger' : 'neutral'}
          title={t('roles.admin.reports')}
          subtitle={
            counts.reports > 0
              ? t('roles.admin.reportsCount', { count: counts.reports })
              : t('roles.admin.none')
          }
          trailing={count(counts.reports)}
          onPress={() => router.push('/admin/reports')}
        />
        {admin ? (
          <ListRow
            icon={Megaphone}
            tone="primary"
            title={t('roles.admin.announcements')}
            subtitle={t('roles.admin.announcementsHint')}
            onPress={() => router.push('/admin/announcements')}
          />
        ) : null}
        {admin ? (
          <ListRow
            icon={Users}
            tone="primary"
            title={t('roles.admin.users')}
            subtitle={t('roles.admin.usersHint')}
            onPress={() => router.push('/admin/users')}
          />
        ) : null}
        {admin ? (
          <ListRow
            icon={CalendarRange}
            tone="primary"
            title={t('roles.admin.calendar')}
            subtitle={t('roles.admin.calendarHint')}
            onPress={() => router.push('/admin/academic-calendar')}
          />
        ) : null}
      </ListGroup>
      <AppText variant="caption" muted style={{ paddingHorizontal: spacing.xs }}>
        {t('roles.admin.panelHint')}
      </AppText>
    </View>
  );
}
