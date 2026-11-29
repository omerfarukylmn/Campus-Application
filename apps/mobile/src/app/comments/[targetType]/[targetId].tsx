import {
  COMMENT_SORTS,
  COMMENT_TARGETS,
  type CommentSort,
  type CommentTargetType,
} from '@kampus/shared';
import { useLocalSearchParams } from 'expo-router';
import { FileText, MessageSquare } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, EmptyState, ErrorState, FilterChips, TopBar } from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import { type CommentTargetRef, useCommentSummary, useComments } from '@/features/comments/api';
import { ReviewItem, ReviewItemSkeleton } from '@/features/comments/review-item';
import { ReviewSummary, ReviewSummarySkeleton } from '@/features/comments/review-summary';
import { useReviewActions } from '@/features/comments/use-review-actions';
import { useTheme } from '@/theme';

const isTargetType = (value: string | undefined): value is CommentTargetType =>
  COMMENT_TARGETS.includes(value as CommentTargetType);

/**
 * Bir kaydın bütün yorumları — Sahibi: Üye 6 · Tasarım: design/make/src/kampus/Dorms.tsx → Reviews
 * Rota: /comments/<tür>/<kimlik>?title=<kaydın adı>. Özet, sıralama, sonsuz liste, altta "Yorum yaz".
 */
export default function CommentsScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ targetType: string; targetId: string; title?: string }>();
  if (!isTargetType(params.targetType) || !params.targetId) {
    return (
      <View style={[styles.flex, { backgroundColor: colors.background }]}>
        <TopBar title={t('comments.title')} />
        <EmptyState icon={FileText} title={t('comments.removedTarget')} />
      </View>
    );
  }
  return (
    <Comments
      target={{ type: params.targetType, id: params.targetId }}
      title={params.title ?? ''}
    />
  );
}

function Comments({ target, title }: { target: CommentTargetRef; title: string }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const [order, setOrder] = useState<CommentSort>('new');
  const summary = useCommentSummary(target);
  const list = useComments(target, order);
  const reviews = useReviewActions(target);
  const refresh = usePullToRefresh(() => Promise.all([summary.refetch(), list.refetch()]));
  const mine = summary.data?.myComment ?? null;
  const total = list.data?.total ?? 0;

  const header = (
    <View style={{ gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xs }}>
      {title ? (
        <AppText variant="caption" muted numberOfLines={1}>
          {title}
        </AppText>
      ) : null}
      {summary.isPending ? (
        <ReviewSummarySkeleton />
      ) : summary.data && summary.data.ratingCount > 0 ? (
        <ReviewSummary summary={summary.data} />
      ) : null}
      {total > 1 || order !== 'new' ? (
        <View style={{ marginHorizontal: -spacing.lg }}>
          <FilterChips
            items={COMMENT_SORTS.map((value) => t(`comments.sort.${value}`))}
            value={COMMENT_SORTS.indexOf(order)}
            onChange={(i) => setOrder(COMMENT_SORTS[i] ?? 'new')}
          />
        </View>
      ) : null}
    </View>
  );

  const empty = list.isPending ? (
    <View accessibilityLabel={t('common.loading')}>
      {[0, 1, 2].map((i) => (
        <ReviewItemSkeleton key={i} />
      ))}
    </View>
  ) : list.isError ? (
    <ErrorState message={list.error.message} onRetry={() => void list.refetch()} />
  ) : (
    <EmptyState
      icon={MessageSquare}
      title={t('comments.emptyTitle')}
      description={t('comments.emptyText')}
      actionLabel={t('comments.emptyAction')}
      onAction={() => reviews.openWrite(mine)}
    />
  );

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar title={t('comments.title')} />
      <FlatList
        data={list.data?.items ?? []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ReviewItem comment={item} {...reviews.actionsFor(item)} />}
        ItemSeparatorComponent={Divider}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={list.isFetchingNextPage ? <ReviewItemSkeleton /> : null}
        onEndReached={() => {
          if (list.hasNextPage && !list.isFetchingNextPage) void list.fetchNextPage();
        }}
        onEndReachedThreshold={0.4}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingBottom: 96 + insets.bottom,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl {...refresh} tintColor={colors.primary} colors={[colors.primary]} />
        }
      />
      <View
        style={[
          styles.footer,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.md,
            paddingBottom: Math.max(insets.bottom, spacing.md),
          },
        ]}
      >
        <Button
          fullWidth
          label={mine ? t('comments.editMine') : t('comments.write')}
          onPress={() => reviews.openWrite(mine)}
        />
      </View>
      {reviews.elements}
    </View>
  );
}

function Divider() {
  const { colors } = useTheme();
  return <View style={[styles.divider, { backgroundColor: colors.border }]} />;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  divider: { height: 1 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopWidth: 1 },
});
