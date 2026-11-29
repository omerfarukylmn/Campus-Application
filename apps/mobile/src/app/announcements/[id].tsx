import { formatDateTimeTr } from '@kampus/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { FileText, Megaphone, Paperclip, Share2, UserRound } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Linking, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Appear,
  Badge,
  Button,
  EmptyState,
  ErrorState,
  IconButton,
  ListGroup,
  ListRow,
  Skeleton,
  TopBar,
} from '@/components/ui';
import { ApiClientError } from '@/core/api/errors';
import { type Announcement, useAnnouncement } from '@/features/announcements/api';
import { CATEGORY_STYLE } from '@/features/announcements/category';
import { fontFamily, useTheme } from '@/theme';

/**
 * Duyuru detayı — Sahibi: Üye 1 · Tasarım: design/make/src/kampus/Inbox.tsx → AnnouncementDetail
 * Yayından kaldırılmış duyuru (404) "Duyuru kaldırıldı" olarak gösterilir.
 */
export default function AnnouncementDetailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const query = useAnnouncement(id ?? '');
  const announcement = query.data;
  const gone = query.error instanceof ApiClientError && query.error.status === 404;

  const share = () => {
    if (!announcement) return;
    void Share.share({
      message: t('announcements.shareText', {
        title: announcement.title,
        unit: announcement.unit,
      }),
    });
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <TopBar
        title={t('announcements.detailTitle')}
        right={
          announcement ? (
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
          description={t('announcements.goneText')}
          actionLabel={t('announcements.goneAction')}
          onAction={() => router.replace('/announcements')}
        />
      ) : query.isError ? (
        <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
      ) : (
        <Article announcement={query.data} onShare={share} />
      )}
    </View>
  );
}

function Article({
  announcement: a,
  onShare,
}: {
  announcement: Announcement;
  onShare: () => void;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing, radius } = useTheme();
  const paragraphs = a.body.split(/\n\s*\n/).filter((p) => p.trim().length > 0);

  return (
    <ScrollView
      contentContainerStyle={{
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.lg,
        paddingBottom: insets.bottom + spacing.xl,
      }}
    >
      <Appear index={0}>
        <View style={[styles.row, { gap: spacing.sm }]}>
          <Badge
            label={t(`announcements.categories.${a.category}`)}
            tone={CATEGORY_STYLE[a.category].tone}
            icon={CATEGORY_STYLE[a.category].icon}
          />
          {a.department ? (
            <Badge label={t('announcements.staff.departmentBadge')} tone="tertiary" />
          ) : null}
          {a.isPinned ? (
            <AppText variant="small" style={{ color: colors.primary }}>
              {t('announcements.pinned')}
            </AppText>
          ) : null}
        </View>
        <AppText variant="title" accessibilityRole="header" style={{ marginTop: spacing.md }}>
          {a.title}
        </AppText>
        <View style={[styles.row, { gap: spacing.md, marginTop: spacing.md }]}>
          <View style={[styles.unitIcon, { backgroundColor: colors.primaryContainer }]}>
            <Megaphone size={18} color={colors.onPrimaryContainer} />
          </View>
          <View style={styles.flex}>
            <AppText variant="label">{a.unit}</AppText>
            {a.publishedAt ? (
              <AppText variant="caption" muted>
                {formatDateTimeTr(a.publishedAt)}
              </AppText>
            ) : null}
          </View>
        </View>
      </Appear>

      <Appear index={1} style={{ marginTop: spacing.xl, gap: spacing.lg }}>
        {paragraphs.map((paragraph, i) => (
          <AppText key={i} selectable>
            {paragraph.trim()}
          </AppText>
        ))}
      </Appear>

      {a.keyDates.length > 0 ? (
        <Appear
          index={2}
          style={{
            marginTop: spacing.xl,
            padding: spacing.lg,
            gap: spacing.sm,
            borderRadius: radius.lg,
            backgroundColor: colors.surfaceMuted,
          }}
        >
          <AppText variant="label" accessibilityRole="header">
            {t('announcements.keyDates')}
          </AppText>
          {a.keyDates.map((item) => (
            <View key={item.label} style={[styles.row, styles.between, { gap: spacing.md }]}>
              <AppText muted style={styles.flex}>
                {item.label}
              </AppText>
              <AppText style={{ fontFamily: fontFamily.semibold }}>{item.value}</AppText>
            </View>
          ))}
        </Appear>
      ) : null}

      {a.attachments.length > 0 ? (
        <Appear index={3} style={{ marginTop: spacing.xl, gap: spacing.sm }}>
          <AppText variant="label" accessibilityRole="header">
            {t('announcements.attachments')}
          </AppText>
          <ListGroup>
            {a.attachments.map((file) => (
              <ListRow
                key={file.url}
                icon={Paperclip}
                tone="danger"
                title={file.name}
                subtitle={hostOf(file.url)}
                onPress={() => void Linking.openURL(file.url)}
              />
            ))}
          </ListGroup>
        </Appear>
      ) : null}

      {a.author ? (
        <Appear index={4} style={{ marginTop: spacing.xl }}>
          <ListGroup>
            <ListRow
              icon={UserRound}
              tone="tertiary"
              title={a.author.fullName}
              subtitle={
                a.department
                  ? t('announcements.staff.authorOf', { department: a.department.name })
                  : t('announcements.staff.author')
              }
              onPress={() =>
                router.push({ pathname: '/users/[id]', params: { id: a.author?.id ?? '' } })
              }
            />
          </ListGroup>
        </Appear>
      ) : null}

      <Appear index={5} style={{ marginTop: spacing.xl }}>
        <Button
          fullWidth
          variant="tonal"
          icon={Share2}
          label={t('announcements.share')}
          onPress={onShare}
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
      <Skeleton width={96} height={24} />
      <Skeleton height={28} />
      <Skeleton width="75%" height={28} />
      <Skeleton width="50%" />
      {[0, 1, 2, 3, 4].map((i) => (
        <Skeleton key={i} />
      ))}
    </View>
  );
}

/** "https://www.firat.edu.tr/a.pdf" → "www.firat.edu.tr" (RN'deki URL sınıfı host desteklemez) */
const hostOf = (url: string) => url.replace(/^[a-z]+:\/\//i, '').split('/')[0] ?? url;

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { justifyContent: 'space-between' },
  unitIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
