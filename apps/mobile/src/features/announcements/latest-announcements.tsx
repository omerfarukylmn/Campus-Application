import { formatRelativeTr } from '@kampus/shared';
import { useRouter } from 'expo-router';
import { AlertTriangle, GraduationCap, Megaphone } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { ListGroup, ListRow, Skeleton } from '@/components/ui';
import { useAuth } from '@/core/auth/use-auth';
import { useTheme } from '@/theme';
import { useDepartmentFeed, useLatestAnnouncements } from './api';
import { CATEGORY_STYLE } from './category';
import { useWebDay } from './web-day';

/**
 * Anasayfadaki "Duyurular" bölümü: öğrencinin bölüm sitesinde duyuru varsa son 3 bölüm duyurusu,
 * yoksa (misafir, bölüm seçilmemiş, site yok) uygulamanın son 3 duyurusu.
 */
export function LatestAnnouncements() {
  const { t } = useTranslation();
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const department = useDepartmentFeed(isSignedIn);
  const latest = useLatestAnnouncements(3);
  const webDay = useWebDay();
  const departmentItems = department.data?.state === 'OK' ? department.data.items.slice(0, 3) : [];

  if (isSignedIn && department.isPending) {
    return (
      <ListGroup>
        {[0, 1, 2].map((i) => (
          <RowSkeleton key={i} />
        ))}
      </ListGroup>
    );
  }
  if (departmentItems.length > 0) {
    const name = department.data?.department?.name ?? '';
    return (
      <ListGroup>
        {departmentItems.map((a) => (
          <ListRow
            key={a.id}
            icon={GraduationCap}
            tone="danger"
            title={a.title}
            subtitle={t('announcements.homeDepartment', { name, day: webDay(a.publishedAt) })}
            onPress={() =>
              router.push({ pathname: '/announcements/web/[id]', params: { id: a.id } })
            }
          />
        ))}
      </ListGroup>
    );
  }

  if (latest.isPending) {
    return (
      <ListGroup>
        {[0, 1, 2].map((i) => (
          <RowSkeleton key={i} />
        ))}
      </ListGroup>
    );
  }
  if (latest.isError) {
    return (
      <ListGroup>
        <ListRow
          icon={AlertTriangle}
          tone="danger"
          title={t('announcements.homeError')}
          subtitle={t('announcements.homeRetry')}
          onPress={() => void latest.refetch()}
        />
      </ListGroup>
    );
  }
  if (latest.data.length === 0) {
    return (
      <ListGroup>
        <ListRow icon={Megaphone} tone="neutral" title={t('announcements.homeEmpty')} />
      </ListGroup>
    );
  }
  return (
    <ListGroup>
      {latest.data.map((a) => (
        <ListRow
          key={a.id}
          icon={CATEGORY_STYLE[a.category].icon}
          tone={CATEGORY_STYLE[a.category].tone}
          title={a.title}
          subtitle={a.publishedAt ? `${a.unit} · ${formatRelativeTr(a.publishedAt)}` : a.unit}
          onPress={() => router.push({ pathname: '/announcements/[id]', params: { id: a.id } })}
        />
      ))}
    </ListGroup>
  );
}

function RowSkeleton() {
  const { spacing } = useTheme();
  return (
    <View style={[styles.row, { paddingHorizontal: spacing.lg, gap: spacing.md }]}>
      <Skeleton width={40} height={40} radius={20} />
      <View style={[styles.text, { gap: spacing.sm }]}>
        <Skeleton width="80%" />
        <Skeleton width="45%" height={12} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 64, flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1 },
});
