import { formatDateTimeTr, formatRelativeTr } from '@kampus/shared';
import { useRouter } from 'expo-router';
import { BedDouble, CalendarClock, type LucideIcon, Ticket } from 'lucide-react-native';
import { type ReactElement, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Appear,
  EmptyState,
  ErrorState,
  ListGroup,
  ListRow,
  Skeleton,
  Tabs,
  TopBar,
} from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import {
  type ApprovalKind,
  type DormRevision,
  useAdminCounts,
  usePendingCampaigns,
  usePendingDormRevisions,
  usePendingEvents,
} from '@/features/roles/api';
import { DormRevisionSheet } from '@/features/roles/dorm-revision-sheet';
import { useTheme } from '@/theme';

/**
 * Onay bekleyenler — Sahibi: Üye 2 (moderatör ve yönetici)
 * Etkinlik ve kampanyaya dokununca detayı açılır, onay oradan verilir; yurt güncellemesi
 * alt sayfada değişenleriyle incelenir.
 */
export default function ApprovalsScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [tab, setTab] = useState<ApprovalKind>('events');
  const counts = useAdminCounts(true);
  const label = (kind: ApprovalKind) => {
    const n = counts[kind];
    return n > 0
      ? `${t(`roles.approvals.tabs.${kind}`)} (${n})`
      : t(`roles.approvals.tabs.${kind}`);
  };

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar title={t('roles.approvals.title')} />
      <Tabs
        items={[
          ['events', label('events')],
          ['campaigns', label('campaigns')],
          ['dorms', label('dorms')],
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'events' ? <EventsList /> : tab === 'campaigns' ? <CampaignsList /> : <DormsList />}
    </View>
  );
}

function EventsList() {
  const router = useRouter();
  const query = usePendingEvents();
  return (
    <PendingList
      query={query}
      icon={CalendarClock}
      render={(event) => (
        <ListRow
          icon={CalendarClock}
          tone="warning"
          title={event.title}
          subtitle={`${event.community.name} · ${formatDateTimeTr(event.startsAt)}`}
          trailing={<Submitted at={event.submittedAt} />}
          onPress={() => router.push({ pathname: '/events/[id]', params: { id: event.id } })}
        />
      )}
    />
  );
}

function CampaignsList() {
  const router = useRouter();
  const query = usePendingCampaigns();
  return (
    <PendingList
      query={query}
      icon={Ticket}
      render={(campaign) => (
        <ListRow
          icon={Ticket}
          tone="tertiary"
          title={campaign.title}
          subtitle={`${campaign.business.name} · ${campaign.discountLabel}`}
          trailing={<Submitted at={campaign.submittedAt} />}
          onPress={() => router.push({ pathname: '/campaigns/[id]', params: { id: campaign.id } })}
        />
      )}
    />
  );
}

function DormsList() {
  const query = usePendingDormRevisions();
  const [open, setOpen] = useState<DormRevision | null>(null);
  return (
    <>
      <PendingList
        query={query}
        icon={BedDouble}
        render={(revision) => (
          <ListRow
            icon={BedDouble}
            tone="primary"
            title={revision.dormName}
            subtitle={revision.author?.fullName ?? '—'}
            trailing={<Submitted at={revision.createdAt} />}
            onPress={() => setOpen(revision)}
          />
        )}
      />
      <DormRevisionSheet revision={open} onClose={() => setOpen(null)} />
    </>
  );
}

/** Satırın sağında: ne zaman gönderildi ("2 saat önce") */
function Submitted({ at }: { at: string | null }) {
  const { t } = useTranslation();
  if (!at) return null;
  const date = formatRelativeTr(at);
  return (
    <AppText variant="small" muted accessibilityLabel={t('roles.approvals.submitted', { date })}>
      {date}
    </AppText>
  );
}

interface PendingQuery<T> {
  data: T[] | undefined;
  isPending: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => Promise<unknown>;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => Promise<unknown>;
}

/** Ortak liste: yükleniyor, hata, boş ve çekip yenileme */
function PendingList<T extends { id: string }>({
  query,
  render,
  icon,
}: {
  query: PendingQuery<T>;
  render: (item: T) => ReactElement;
  icon: LucideIcon;
}) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const refresh = usePullToRefresh(query.refetch);

  const empty = query.isPending ? (
    <View accessibilityLabel={t('common.loading')} style={{ gap: spacing.md }}>
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} height={72} />
      ))}
    </View>
  ) : query.isError ? (
    <ErrorState message={query.error?.message} onRetry={() => void query.refetch()} />
  ) : (
    <EmptyState
      icon={icon}
      title={t('roles.approvals.emptyTitle')}
      description={t('roles.approvals.emptyText')}
    />
  );

  return (
    <FlatList
      data={query.data ?? []}
      keyExtractor={(item) => item.id}
      renderItem={({ item, index }) => (
        <Appear index={Math.min(index, 6)}>
          <ListGroup>{render(item)}</ListGroup>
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
        paddingBottom: insets.bottom + spacing.xl,
        flexGrow: 1,
      }}
      refreshControl={
        <RefreshControl {...refresh} tintColor={colors.primary} colors={[colors.primary]} />
      }
    />
  );
}

function Gap() {
  const { spacing } = useTheme();
  return <View style={{ height: spacing.sm }} />;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
