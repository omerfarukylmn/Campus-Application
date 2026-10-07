import { formatRelativeTr } from '@kampus/shared';
import { useRouter } from 'expo-router';
import { ExternalLink, GraduationCap, LogIn, Megaphone, UserPen } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { FlatList, Linking, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Appear, Banner, Button, EmptyState, ErrorState } from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import { useAuth } from '@/core/auth/use-auth';
import { useTheme } from '@/theme';
import { AnnouncementCardSkeleton } from './announcement-card';
import { type DepartmentFeed, useDepartmentFeed } from './api';
import { WebAnnouncementCard } from './web-announcement-card';
import { useWebDay } from './web-day';

/** "https://bilgisayarmf.firat.edu.tr" → "bilgisayarmf.firat.edu.tr" */
const hostOf = (url: string) => url.replace(/^[a-z]+:\/\//i, '').split('/')[0] ?? url;

/**
 * "Bölümüm" sekmesi: öğrencinin bölüm sitesindeki duyurular (ör. bilgisayarmf.firat.edu.tr).
 * Misafir, bölümü seçilmemiş ve bölüm sitesi tanımlı olmayan durumlar ayrı anlatılır. Sahibi: Üye 1
 */
export function DepartmentFeedList() {
  const { t } = useTranslation();
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const { spacing } = useTheme();
  const feed = useDepartmentFeed(isSignedIn);

  if (!isSignedIn) {
    return (
      <EmptyState
        icon={LogIn}
        title={t('announcements.department.guestTitle')}
        description={t('announcements.department.guestText')}
        actionLabel={t('announcements.department.login')}
        onAction={() => router.push('/login')}
      />
    );
  }
  if (feed.isPending) {
    return (
      <View style={{ padding: spacing.lg, gap: spacing.md }}>
        {[0, 1, 2, 3].map((i) => (
          <AnnouncementCardSkeleton key={i} />
        ))}
      </View>
    );
  }
  if (feed.isError) {
    return <ErrorState message={feed.error.message} onRetry={() => void feed.refetch()} />;
  }
  const data = feed.data;
  if (data.state === 'NO_DEPARTMENT') {
    return (
      <EmptyState
        icon={UserPen}
        title={t('announcements.department.noDepartmentTitle')}
        description={t('announcements.department.noDepartmentText')}
        actionLabel={t('announcements.department.chooseDepartment')}
        onAction={() => router.push('/profile/edit')}
      />
    );
  }
  if (data.state === 'NO_WEBSITE') {
    return (
      <EmptyState
        icon={GraduationCap}
        title={t('announcements.department.noWebsiteTitle')}
        description={t('announcements.department.noWebsiteText', {
          name: data.department?.name ?? '',
        })}
      />
    );
  }
  return <FeedList data={data} refresh={feed.refresh} />;
}

function FeedList({ data, refresh }: { data: DepartmentFeed; refresh: () => Promise<void> }) {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const pull = usePullToRefresh(refresh);
  const webDay = useWebDay();
  const site = data.department?.websiteUrl ?? '';
  const openSite = () => void Linking.openURL(`${site.replace(/\/+$/, '')}/announcements-all`);

  return (
    <FlatList
      data={data.items}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{
        padding: spacing.lg,
        gap: spacing.md,
        paddingBottom: insets.bottom + spacing.xl,
        flexGrow: 1,
      }}
      ListHeaderComponent={
        <View style={{ gap: spacing.md }}>
          <View style={[styles.row, { gap: spacing.md }]}>
            <View style={[styles.icon, { backgroundColor: colors.primaryContainer }]}>
              <GraduationCap size={20} color={colors.onPrimaryContainer} />
            </View>
            <View style={styles.flex}>
              <AppText variant="label" numberOfLines={1}>
                {data.department?.name}
              </AppText>
              <AppText variant="caption" muted numberOfLines={1}>
                {data.syncedAt
                  ? t('announcements.department.source', {
                      host: hostOf(site),
                      time: formatRelativeTr(data.syncedAt),
                    })
                  : hostOf(site)}
              </AppText>
            </View>
          </View>
          {data.failing ? (
            <Banner tone="warning" message={t('announcements.department.failing')} />
          ) : null}
        </View>
      }
      renderItem={({ item, index }) => (
        <Appear index={index}>
          <WebAnnouncementCard
            item={item}
            day={webDay(item.publishedAt)}
            onPress={() =>
              router.push({ pathname: '/announcements/web/[id]', params: { id: item.id } })
            }
          />
        </Appear>
      )}
      ListEmptyComponent={
        <EmptyState
          icon={Megaphone}
          title={t('announcements.department.emptyTitle')}
          description={
            data.failing
              ? t('announcements.department.unreachableText')
              : t('announcements.department.emptyText')
          }
          actionLabel={t('announcements.department.openSite')}
          onAction={openSite}
        />
      }
      ListFooterComponent={
        data.items.length > 0 ? (
          <Button
            variant="text"
            icon={ExternalLink}
            label={t('announcements.department.openSite')}
            onPress={openSite}
          />
        ) : null
      }
      refreshControl={
        <RefreshControl {...pull} tintColor={colors.primary} colors={[colors.primary]} />
      }
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, minWidth: 0 },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
