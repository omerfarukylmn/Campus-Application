import { Role } from '@kampus/shared';
import { useRouter } from 'expo-router';
import { Megaphone } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { AppText, ListGroup, ListRow } from '@/components/ui';
import { useAuth } from '@/core/auth/use-auth';
import { useMyProfile } from '@/features/profile/api';
import { useTheme } from '@/theme';
import { editorHref } from './manage-list';
import { useManagedAnnouncements } from './manage-api';

/**
 * Profilde "Personel" bölümü: bölüm duyurularım. Yalnızca personel rolü olana görünür (yönetici
 * duyuruları Yönetim bölümünden yazar). Sahibi: Üye 1
 */
export function MyAnnouncementsSection() {
  const { user } = useAuth();
  // hasRole yöneticiyi de kapsar; burada yalnızca gerçekten personel olanlar
  const staff = !!user?.roles.includes(Role.STAFF);
  return staff ? <Section /> : null;
}

function Section() {
  const { t } = useTranslation();
  const router = useRouter();
  const { spacing } = useTheme();
  const department = useMyProfile().data?.department ?? null;
  const mine = useManagedAnnouncements('staff');
  const count = mine.data?.length ?? 0;

  return (
    <View style={{ gap: spacing.sm, paddingHorizontal: spacing.lg }}>
      <AppText
        variant="small"
        muted
        accessibilityRole="header"
        style={{ letterSpacing: 0.8, paddingHorizontal: spacing.xs }}
      >
        {t('roles.names.STAFF').toLocaleUpperCase('tr-TR')}
      </AppText>
      <ListGroup>
        <ListRow
          icon={Megaphone}
          tone="primary"
          title={t('announcements.staff.section')}
          subtitle={
            !department
              ? t('announcements.staff.noDepartmentHint')
              : count > 0
                ? t('announcements.staff.sectionCount', { count, department: department.name })
                : t('announcements.staff.sectionHint', { department: department.name })
          }
          onPress={() =>
            router.push(count > 0 ? '/announcements/mine' : editorHref('staff', 'new'))
          }
        />
      </ListGroup>
    </View>
  );
}
