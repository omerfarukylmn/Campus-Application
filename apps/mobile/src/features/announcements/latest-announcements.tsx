import { formatRelativeTr } from '@kampus/shared';
import { useRouter } from 'expo-router';
import { AlertTriangle, Megaphone } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { ListGroup, ListRow, Skeleton } from '@/components/ui';
import { useTheme } from '@/theme';
import { useLatestAnnouncements } from './api';
import { CATEGORY_STYLE } from './category';

/** Anasayfadaki "Duyurular" bölümü: son 3 duyuru (yükleniyor, hata ve boş durumlarıyla) */
export function LatestAnnouncements() {
  const { t } = useTranslation();
  const router = useRouter();
  const latest = useLatestAnnouncements(3);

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
