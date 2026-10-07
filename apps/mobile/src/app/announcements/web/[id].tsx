import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ExternalLink,
  FileText,
  Globe,
  GraduationCap,
  Paperclip,
  Share2,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Linking, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Appear,
  Banner,
  Button,
  EmptyState,
  ErrorState,
  IconButton,
  ListGroup,
  ListRow,
  Photo,
  Skeleton,
  TopBar,
} from '@/components/ui';
import { ApiClientError } from '@/core/api/errors';
import { useWebAnnouncement, type WebAnnouncementDetail } from '@/features/announcements/api';
import { useWebDay } from '@/features/announcements/web-day';
import { useTheme } from '@/theme';

/**
 * Bölüm ya da üniversite sitesinden okunan duyuru — Sahibi: Üye 1
 * Metin ve ekler ilk açılışta siteden okunur; site o an açılmıyorsa kısa metin gösterilir ve
 * "Sitede aç" ile duyurunun kendisine gidilir.
 */
export default function WebAnnouncementScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const query = useWebAnnouncement(id ?? '');
  const item = query.data;
  const gone = query.error instanceof ApiClientError && query.error.status === 404;

  const share = () => {
    if (!item) return;
    void Share.share({ message: `${item.title}\n${item.url}` });
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <TopBar
        title={t('announcements.detailTitle')}
        right={
          item ? (
            <IconButton icon={Share2} label={t('announcements.share')} onPress={share} />
          ) : null
        }
      />
      {query.isPending ? (
        <DetailSkeleton />
      ) : gone ? (
        <EmptyState
          icon={FileText}
          title={t('announcements.goneTitle')}
          description={t('announcements.web.goneText')}
          actionLabel={t('announcements.goneAction')}
          onAction={() => router.replace('/announcements')}
        />
      ) : query.isError ? (
        <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
      ) : (
        <Article item={query.data} />
      )}
    </View>
  );
}

function Article({ item }: { item: WebAnnouncementDetail }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colors, spacing, radius } = useTheme();
  const webDay = useWebDay();
  const department = item.source === 'DEPARTMENT';
  const text = item.body?.trim() ? item.body : item.summary;
  const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
  const openSite = () => void Linking.openURL(item.url);

  return (
    <ScrollView
      contentContainerStyle={{
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.lg,
        paddingBottom: insets.bottom + spacing.xl,
      }}
    >
      <Appear index={0}>
        <AppText variant="title" accessibilityRole="header" selectable>
          {item.title}
        </AppText>
        <View style={[styles.row, { gap: spacing.md, marginTop: spacing.md }]}>
          <View style={[styles.unitIcon, { backgroundColor: colors.primaryContainer }]}>
            {department ? (
              <GraduationCap size={18} color={colors.onPrimaryContainer} />
            ) : (
              <Globe size={18} color={colors.onPrimaryContainer} />
            )}
          </View>
          <View style={styles.flex}>
            <AppText variant="label" numberOfLines={1}>
              {item.sourceHost}
            </AppText>
            <AppText variant="caption" muted>
              {webDay(item.publishedAt)}
            </AppText>
          </View>
        </View>
      </Appear>

      {item.imageUrl ? (
        <Appear index={1} style={{ marginTop: spacing.xl }}>
          <Photo
            uri={item.imageUrl}
            alt={item.title}
            radius={radius.lg}
            contentFit="contain"
            style={styles.image}
          />
        </Appear>
      ) : null}

      {item.body === null ? (
        <Appear index={1} style={{ marginTop: spacing.xl }}>
          <Banner tone="primary" icon={Globe} message={t('announcements.web.onlySummary')} />
        </Appear>
      ) : null}

      <Appear index={2} style={{ marginTop: spacing.xl, gap: spacing.lg }}>
        {paragraphs.map((paragraph, i) => (
          <AppText key={i} selectable>
            {paragraph.trim()}
          </AppText>
        ))}
      </Appear>

      {item.attachments.length > 0 ? (
        <Appear index={3} style={{ marginTop: spacing.xl, gap: spacing.sm }}>
          <AppText variant="label" accessibilityRole="header">
            {t('announcements.web.links')}
          </AppText>
          <ListGroup>
            {item.attachments.map((file) => (
              <ListRow
                key={file.url}
                icon={
                  /\.(pdf|docx?|xlsx?|pptx?|zip|rar)$/i.test(file.url) ? Paperclip : ExternalLink
                }
                tone="danger"
                title={file.name}
                subtitle={hostOf(file.url)}
                onPress={() => void Linking.openURL(file.url)}
              />
            ))}
          </ListGroup>
        </Appear>
      ) : null}

      <Appear index={4} style={{ marginTop: spacing.xl }}>
        <Button
          fullWidth
          variant="tonal"
          icon={ExternalLink}
          label={t('announcements.web.openSite')}
          onPress={openSite}
        />
      </Appear>
    </ScrollView>
  );
}

function DetailSkeleton() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  return (
    <View style={{ padding: spacing.lg, gap: spacing.md }} accessibilityLabel={t('common.loading')}>
      <Skeleton height={28} />
      <Skeleton width="75%" height={28} />
      <Skeleton width="50%" />
      {[0, 1, 2, 3, 4].map((i) => (
        <Skeleton key={i} />
      ))}
    </View>
  );
}

/** "https://www.firat.edu.tr/a.pdf" → "www.firat.edu.tr" */
const hostOf = (url: string) => url.replace(/^[a-z]+:\/\//i, '').split('/')[0] ?? url;

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center' },
  unitIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { width: '100%', aspectRatio: 16 / 9 },
});
