import { useRouter } from 'expo-router';
import { MessageSquare } from 'lucide-react-native';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText, Button, Card, EmptyState, ErrorState } from '@/components/ui';
import { useTheme } from '@/theme';
import { type CommentTargetRef, useCommentSummary, usePreviewComments } from './api';
import { ReviewItem, ReviewItemSkeleton } from './review-item';
import { ReviewSummary, ReviewSummarySkeleton } from './review-summary';
import { useReviewActions } from './use-review-actions';

/**
 * Detay ekranlarındaki yorum bölümü (etkinlik, yurt, yemek ...) — Sahibi: Üye 6
 * Tasarım: design/make/src/kampus/m3.tsx → ReviewSection. Özet, ilk iki yorum, "Tümü" ve
 * "Yorum yaz" / "Yorumunu düzenle". Yükleniyor, boş ve hata durumlarını kendisi gösterir.
 *   <ReviewSection target={{ type: 'EVENT', id: event.id }} title={event.title} />
 */
export function ReviewSection({ target, title }: { target: CommentTargetRef; title: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors, spacing } = useTheme();
  const summary = useCommentSummary(target);
  const preview = usePreviewComments(target);
  const reviews = useReviewActions(target);
  const mine = summary.data?.myComment ?? null;
  const items = preview.data?.data ?? [];
  const total = summary.data?.commentCount ?? 0;

  const openAll = () =>
    router.push({
      pathname: '/comments/[targetType]/[targetId]',
      params: { targetType: target.type, targetId: target.id, title },
    });

  const renderBody = () => {
    if (summary.isPending || preview.isPending) {
      return (
        <View accessibilityLabel={t('common.loading')}>
          <ReviewSummarySkeleton />
          <ReviewItemSkeleton />
        </View>
      );
    }
    if (summary.isError || preview.isError) {
      return (
        <ErrorState
          message={(summary.error ?? preview.error)?.message}
          onRetry={() => {
            void summary.refetch();
            void preview.refetch();
          }}
        />
      );
    }
    if (total === 0) {
      return (
        <EmptyState
          icon={MessageSquare}
          title={t('comments.emptyTitle')}
          description={t('comments.emptyText')}
          actionLabel={mine ? t('comments.editMine') : t('comments.emptyAction')}
          onAction={() => reviews.openWrite(mine)}
        />
      );
    }
    return (
      <View style={{ gap: spacing.md }}>
        {summary.data.ratingCount > 0 ? (
          <Card>
            <ReviewSummary summary={summary.data} />
          </Card>
        ) : null}
        <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
          {items.map((comment, i) => (
            <Fragment key={comment.id}>
              {i > 0 ? <View style={[styles.divider, { backgroundColor: colors.border }]} /> : null}
              <ReviewItem comment={comment} {...reviews.actionsFor(comment)} />
            </Fragment>
          ))}
        </Card>
        <Button
          fullWidth
          variant="tonal"
          label={mine ? t('comments.editMine') : t('comments.write')}
          onPress={() => reviews.openWrite(mine)}
        />
      </View>
    );
  };

  return (
    <View style={{ gap: spacing.md }}>
      <View style={styles.header}>
        <AppText variant="heading" accessibilityRole="header" style={styles.flex}>
          {t('comments.title')}
          {total > 0 ? <AppText variant="heading" muted>{` · ${total}`}</AppText> : null}
        </AppText>
        {total > items.length ? (
          <Button variant="text" label={t('comments.seeAll')} onPress={openAll} />
        ) : null}
      </View>
      {renderBody()}
      {reviews.elements}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  divider: { height: 1 },
});
