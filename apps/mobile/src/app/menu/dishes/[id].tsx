import { useLocalSearchParams } from 'expo-router';
import { Flame, Leaf, Star, UtensilsCrossed } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Appear,
  Badge,
  Card,
  EmptyState,
  ErrorState,
  ListGroup,
  ListRow,
  Skeleton,
  TopBar,
} from '@/components/ui';
import { ApiClientError } from '@/core/api/errors';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import { type CommentTargetRef, useCommentSummary } from '@/features/comments/api';
import { ReviewSection } from '@/features/comments/review-section';
import { useReviewActions } from '@/features/comments/use-review-actions';
import { type Dish, useDish } from '@/features/menu/api';
import { formatDayMonth } from '@/features/menu/format';
import { useTheme } from '@/theme';

/**
 * Yemek: puanla ve yorumlar — Sahibi: Üye 5 · Tasarım: design/make/src/kampus/Dining.tsx → DishReviews
 * Puanlar yemeğe bağlıdır ve günler boyunca birikir (comments, TargetType MEAL).
 */
export default function DishScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const query = useDish(id ?? '');
  const gone = query.error instanceof ApiClientError && query.error.status === 404;

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar title={query.data?.name ?? t('menu.dish.title')} />
      {query.isPending ? (
        <DishSkeleton />
      ) : gone ? (
        <EmptyState
          icon={UtensilsCrossed}
          title={t('menu.dish.title')}
          description={query.error?.message}
        />
      ) : query.isError ? (
        <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
      ) : (
        <DishBody dish={query.data} refetch={query.refetch} />
      )}
    </View>
  );
}

function DishBody({ dish, refetch }: { dish: Dish; refetch: () => Promise<unknown> }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const target: CommentTargetRef = { type: 'MEAL', id: dish.id };
  const summary = useCommentSummary(target);
  const reviews = useReviewActions(target);
  const refresh = usePullToRefresh(() => Promise.all([refetch(), summary.refetch()]));
  const mine = summary.data?.myComment ?? null;
  const served = (s: NonNullable<Dish['lastServed']>) =>
    t('menu.dish.servedOn', { meal: t(`menu.mealShort.${s.type}`), date: formatDayMonth(s.date) });

  return (
    <ScrollView
      contentContainerStyle={{
        padding: spacing.lg,
        paddingBottom: insets.bottom + spacing.xl,
        gap: spacing.lg,
      }}
      refreshControl={
        <RefreshControl {...refresh} tintColor={colors.primary} colors={[colors.primary]} />
      }
    >
      <Appear index={0} style={[styles.row, styles.wrap, { gap: spacing.sm }]}>
        <Badge label={t(`menu.categories.${dish.category}`)} tone="neutral" />
        {dish.calories ? (
          <Badge label={t('menu.kcal', { count: dish.calories })} tone="warning" icon={Flame} />
        ) : null}
        {dish.isVegetarian ? (
          <Badge label={t('menu.vegetarian')} tone="success" icon={Leaf} />
        ) : null}
      </Appear>

      {dish.lastServed || dish.nextServed ? (
        <Appear index={1}>
          <ListGroup>
            {dish.lastServed ? (
              <ListRow title={served(dish.lastServed)} subtitle={t('menu.dish.lastServed')} />
            ) : null}
            {dish.nextServed ? (
              <ListRow title={served(dish.nextServed)} subtitle={t('menu.dish.nextServed')} />
            ) : null}
          </ListGroup>
        </Appear>
      ) : null}

      <Appear index={2}>
        {dish.lastServed ? (
          <Card>
            <AppText variant="label">{t('menu.dish.rateTitle')}</AppText>
            <AppText variant="caption" muted>
              {t('menu.dish.rateHint')}
            </AppText>
            <View style={[styles.row, { marginTop: spacing.sm, marginLeft: -6 }]}>
              {[1, 2, 3, 4, 5].map((n) => {
                const on = n <= (mine?.rating ?? 0);
                return (
                  <Pressable
                    key={n}
                    accessibilityRole="button"
                    accessibilityLabel={t('comments.starsLabel', { count: n })}
                    onPress={() => reviews.openWrite(mine, n)}
                    style={styles.star}
                  >
                    <Star
                      size={28}
                      color={on ? colors.warning : colors.outline}
                      fill={on ? colors.warning : 'transparent'}
                    />
                  </Pressable>
                );
              })}
            </View>
          </Card>
        ) : (
          <Card>
            <AppText muted>{t('menu.dish.notServed')}</AppText>
          </Card>
        )}
      </Appear>

      {dish.lastServed ? (
        <Appear index={3}>
          <ReviewSection target={target} title={dish.name} />
        </Appear>
      ) : null}
      {reviews.elements}
    </ScrollView>
  );
}

function DishSkeleton() {
  const { spacing, radius } = useTheme();
  return (
    <View style={{ padding: spacing.lg, gap: spacing.md }}>
      <Skeleton width={180} height={24} />
      <Skeleton height={64} radius={radius.lg} />
      <Skeleton height={110} radius={radius.lg} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexWrap: 'wrap' },
  star: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
