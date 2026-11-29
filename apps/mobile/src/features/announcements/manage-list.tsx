import { formatDateTr } from '@kampus/shared';
import { type Href, useRouter } from 'expo-router';
import { Megaphone, Pin, PinOff, Plus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Appear,
  Badge,
  Card,
  EmptyState,
  ErrorState,
  Fab,
  IconButton,
  Skeleton,
  TopBar,
  type Tone,
  useSnackbar,
} from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import { useTheme } from '@/theme';
import {
  type ManagedAnnouncement,
  type ManageMode,
  useManagedAnnouncements,
  useSaveManagedAnnouncement,
} from './manage-api';

const STATUS_TONE: Record<ManagedAnnouncement['status'], Tone> = {
  DRAFT: 'neutral',
  SCHEDULED: 'primary',
  PUBLISHED: 'success',
  EXPIRED: 'warning',
};

/** Düzenleme ekranının yolu: yönetici /admin/announcements/<id>, personel /announcements/write/<id> */
export const editorHref = (mode: ManageMode, id: string): Href =>
  mode === 'admin'
    ? { pathname: '/admin/announcements/[id]', params: { id } }
    : { pathname: '/announcements/write/[id]', params: { id } };

/**
 * Duyuru listesi — Sahibi: Üye 1
 * admin: bütün duyurular (taslak, zamanlanmış, yayında); sabitle düğmesi listenin başına alır.
 * staff: personelin kendi bölüm duyuruları; sabitleme yok.
 */
export function ManageAnnouncementsScreen({ mode }: { mode: ManageMode }) {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const query = useManagedAnnouncements(mode);
  const refresh = usePullToRefresh(query.refetch);
  const staff = mode === 'staff';
  const newLabel = t(staff ? 'announcements.staff.write' : 'announcements.manage.new');

  const empty = query.isPending ? (
    <View accessibilityLabel={t('common.loading')} style={{ gap: spacing.md }}>
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} height={88} />
      ))}
    </View>
  ) : query.isError ? (
    <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
  ) : (
    <EmptyState
      icon={Megaphone}
      title={t(staff ? 'announcements.staff.emptyTitle' : 'announcements.manage.emptyTitle')}
      description={t(staff ? 'announcements.staff.emptyText' : 'announcements.manage.emptyText')}
      actionLabel={newLabel}
      onAction={() => router.push(editorHref(mode, 'new'))}
    />
  );

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar title={t(staff ? 'announcements.staff.title' : 'announcements.manage.title')} />
      <FlatList
        data={query.data ?? []}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => (
          <Appear index={Math.min(index, 6)}>
            <AnnouncementRow announcement={item} mode={mode} />
          </Appear>
        )}
        ItemSeparatorComponent={Gap}
        ListEmptyComponent={empty}
        onEndReached={() => {
          if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
        }}
        onEndReachedThreshold={0.4}
        contentContainerStyle={{
          padding: spacing.lg,
          // Sağ alttaki "Yeni duyuru" butonu son kartı örtmesin
          paddingBottom: insets.bottom + 96,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl {...refresh} tintColor={colors.primary} colors={[colors.primary]} />
        }
      />
      <View
        pointerEvents="box-none"
        style={[styles.fab, { right: spacing.lg, bottom: insets.bottom + spacing.lg }]}
      >
        <Fab icon={Plus} label={newLabel} onPress={() => router.push(editorHref(mode, 'new'))} />
      </View>
    </View>
  );
}

function AnnouncementRow({
  announcement,
  mode,
}: {
  announcement: ManagedAnnouncement;
  mode: ManageMode;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const snackbar = useSnackbar();
  const { colors, spacing } = useTheme();
  const save = useSaveManagedAnnouncement(mode);
  const pinned = announcement.isPinned;

  const togglePin = () =>
    save.mutate(
      { id: announcement.id, input: { isPinned: !pinned } },
      {
        onSuccess: () =>
          snackbar.show(
            t(pinned ? 'announcements.manage.unpinnedDone' : 'announcements.manage.pinnedDone'),
          ),
        onError: (error) => snackbar.show(error.message),
      },
    );

  return (
    <Card
      onPress={() => router.push(editorHref(mode, announcement.id))}
      accessibilityLabel={announcement.title}
    >
      <View style={[styles.row, { gap: spacing.md }]}>
        <View style={[styles.flex, { gap: spacing.xs }]}>
          <View style={[styles.row, styles.wrap, { gap: spacing.xs }]}>
            <Badge
              label={t(`announcements.manage.status.${announcement.status}`)}
              tone={STATUS_TONE[announcement.status]}
            />
            {pinned ? (
              <Badge label={t('announcements.manage.pinned')} tone="primary" icon={Pin} />
            ) : null}
            {mode === 'admin' && announcement.department ? (
              <Badge label={t('announcements.staff.departmentBadge')} tone="tertiary" />
            ) : null}
          </View>
          <AppText variant="label" numberOfLines={2}>
            {announcement.title}
          </AppText>
          <AppText variant="caption" muted numberOfLines={1}>
            {[
              t(`announcements.categories.${announcement.category}`),
              announcement.unit,
              announcement.publishedAt ? formatDateTr(announcement.publishedAt) : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </AppText>
          {/* Yönetici, personelin yazdığı duyuruda yazanı da görür */}
          {mode === 'admin' && announcement.author ? (
            <AppText variant="caption" muted numberOfLines={1}>
              {t('announcements.staff.writtenBy', { name: announcement.author.fullName })}
            </AppText>
          ) : null}
        </View>
        {mode === 'admin' ? (
          <IconButton
            icon={pinned ? PinOff : Pin}
            label={t(pinned ? 'announcements.manage.unpin' : 'announcements.manage.pin')}
            color={pinned ? colors.primary : undefined}
            onPress={togglePin}
          />
        ) : null}
      </View>
    </Card>
  );
}

function Gap() {
  const { spacing } = useTheme();
  return <View style={{ height: spacing.md }} />;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexWrap: 'wrap' },
  fab: { position: 'absolute' },
});
