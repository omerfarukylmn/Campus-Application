import { Globe, GraduationCap } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText, Badge, Card, Photo } from '@/components/ui';
import { useTheme } from '@/theme';
import type { WebAnnouncement } from './api';

const THUMB = 64;

/**
 * Bölüm ya da üniversite sitesinden okunan duyuru kartı: kaynak rozeti, gün, başlık, kısa metin.
 * Ana sitede duyuruya görsel yüklenmişse sağda küçük görsel. Sahibi: Üye 1
 */
export function WebAnnouncementCard({
  item,
  day,
  onPress,
}: {
  item: WebAnnouncement;
  /** useWebDay() ile biçimlenmiş gün */
  day: string;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { spacing, radius } = useTheme();
  const department = item.source === 'DEPARTMENT';
  return (
    <Card onPress={onPress} accessibilityLabel={`${item.title}, ${day}`}>
      <View style={[styles.row, { gap: spacing.sm }]}>
        <Badge
          label={department ? t('announcements.web.department') : t('announcements.web.university')}
          tone={department ? 'danger' : 'primary'}
          icon={department ? GraduationCap : Globe}
        />
        <AppText variant="caption" muted style={styles.date}>
          {day}
        </AppText>
      </View>
      <View style={[styles.row, styles.top, { gap: spacing.md, marginTop: spacing.sm }]}>
        <View style={styles.flex}>
          <AppText variant="label">{item.title}</AppText>
          {item.summary ? (
            <AppText variant="caption" muted numberOfLines={2} style={{ marginTop: spacing.xs }}>
              {item.summary}
            </AppText>
          ) : null}
        </View>
        {item.imageUrl ? (
          <Photo uri={item.imageUrl} radius={radius.md} style={styles.thumb} />
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  top: { alignItems: 'flex-start' },
  flex: { flex: 1, minWidth: 0 },
  date: { marginLeft: 'auto' },
  thumb: { width: THUMB, height: THUMB },
});
