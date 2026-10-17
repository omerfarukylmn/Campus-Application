import { formatRelativeTr } from '@kampus/shared';
import { Flag } from 'lucide-react-native';
import { useState } from 'react';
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
  Skeleton,
  TopBar,
} from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import { type ReportGroup, useOpenReports } from '@/features/roles/api';
import { ReportActionsSheet } from '@/features/roles/report-actions-sheet';
import { useTheme } from '@/theme';

/**
 * Şikayetler — Sahibi: Üye 2 (moderatör ve yönetici)
 * Açık şikayetler en çok bildirilenden; dokununca içerik ve işlemler (kaldır, kapat, geri al) açılır.
 */
export default function ReportsScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const query = useOpenReports();
  const refresh = usePullToRefresh(query.refetch);
  const [open, setOpen] = useState<ReportGroup | null>(null);

  const empty = query.isPending ? (
    <View accessibilityLabel={t('common.loading')} style={{ gap: spacing.md }}>
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} height={96} />
      ))}
    </View>
  ) : query.isError ? (
    <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
  ) : (
    <EmptyState
      icon={Flag}
      title={t('reports.moderation.emptyTitle')}
      description={t('reports.moderation.emptyText')}
    />
  );

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar title={t('reports.moderation.title')} />
      <FlatList
        data={query.data?.items ?? []}
        keyExtractor={(item) => `${item.targetType}-${item.targetId}`}
        renderItem={({ item, index }) => (
          <Appear index={Math.min(index, 6)}>
            <ReportCard group={item} onPress={() => setOpen(item)} />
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
      <ReportActionsSheet group={open} onClose={() => setOpen(null)} />
    </View>
  );
}

function ReportCard({ group, onPress }: { group: ReportGroup; onPress: () => void }) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const preview = group.preview;
  const state = preview?.state ?? 'DELETED';
  return (
    <Card onPress={onPress} accessibilityLabel={preview?.title ?? t('reports.moderation.removed')}>
      <View style={{ gap: spacing.sm }}>
        <View style={[styles.row, { gap: spacing.xs }]}>
          <Badge label={t(`reports.moderation.types.${group.targetType}`)} tone="neutral" />
          <Badge
            label={t('reports.moderation.count', { count: group.reportCount })}
            tone="danger"
          />
          {state !== 'VISIBLE' ? (
            <Badge label={t(`reports.moderation.states.${state}`)} tone="warning" />
          ) : null}
          <AppText variant="small" muted style={styles.end}>
            {formatRelativeTr(group.lastReportedAt)}
          </AppText>
        </View>
        <AppText variant="label" numberOfLines={1}>
          {preview?.title ?? t('reports.moderation.removed')}
        </AppText>
        {preview?.body ? (
          <AppText variant="caption" muted numberOfLines={2}>
            {preview.body}
          </AppText>
        ) : null}
        <AppText variant="small" muted numberOfLines={1}>
          {group.reasons.map((r) => t(`reports.reasons.${r.reason}`)).join(' · ')}
        </AppText>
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
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  end: { marginLeft: 'auto' },
});
