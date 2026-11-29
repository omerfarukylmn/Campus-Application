import type { CommentTargetType } from '@kampus/shared';
import { type Href, useRouter } from 'expo-router';
import { ChevronRight, MessageSquare } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Appear, Banner, Card, EmptyState, ErrorState, TopBar } from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import { type MyComment, useMyComments } from '@/features/comments/api';
import { ReviewItem, ReviewItemSkeleton } from '@/features/comments/review-item';
import { useReviewActions } from '@/features/comments/use-review-actions';
import { useTheme } from '@/theme';

/**
 * Yorumlarım — Sahibi: Üye 6 · Tasarım: design/make/src/kampus/Profile.tsx → Yorumlarım
 * Her kartın üstünde yorumun yazıldığı kayıt (dokununca açılır); moderatör kaldırdıysa gerekçesi.
 */
export default function MyCommentsScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const query = useMyComments();
  const refresh = usePullToRefresh(query.refetch);

  const empty = query.isPending ? (
    <View accessibilityLabel={t('common.loading')} style={{ gap: spacing.md }}>
      {[0, 1, 2].map((i) => (
        <Card key={i}>
          <ReviewItemSkeleton />
        </Card>
      ))}
    </View>
  ) : query.isError ? (
    <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
  ) : (
    <EmptyState
      icon={MessageSquare}
      title={t('comments.emptyMineTitle')}
      description={t('comments.emptyMineText')}
    />
  );

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar title={t('comments.mineTitle')} />
      <FlatList
        data={query.data?.items ?? []}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => (
          <Appear index={Math.min(index, 6)}>
            <MyCommentCard comment={item} />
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
    </View>
  );
}

function MyCommentCard({ comment }: { comment: MyComment }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors, spacing } = useTheme();
  const reviews = useReviewActions({
    type: comment.targetType as CommentTargetType,
    id: comment.targetId,
  });
  const target = comment.target;
  return (
    <Card padded={false} style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md }}>
      <Pressable
        accessibilityRole={target ? 'link' : undefined}
        disabled={!target}
        onPress={() => target && router.push(target.route as Href)}
        style={[styles.row, { gap: spacing.sm, minHeight: 32 }]}
      >
        <AppText variant="small" muted numberOfLines={1} style={styles.flex}>
          {target?.title ?? t('comments.removedTarget')}
        </AppText>
        {target ? <ChevronRight size={16} color={colors.textMuted} /> : null}
      </Pressable>
      {comment.hidden ? (
        <View style={{ marginTop: spacing.sm }}>
          <Banner
            tone="warning"
            message={t('comments.hiddenBanner', { reason: comment.hiddenReason ?? '' })}
          />
        </View>
      ) : null}
      <ReviewItem comment={comment} {...reviews.actionsFor(comment)} />
      {reviews.elements}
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
});
