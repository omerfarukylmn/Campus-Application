import { formatRelativeTr } from '@kampus/shared';
import { type Href, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, Card, EmptyState, ErrorState, Rating, Skeleton } from '@/components/ui';
import { ApiClientError } from '@/core/api/errors';
import { useUserComments } from '@/features/comments/api';
import { ProfileHeader } from '@/features/profile/profile-header';
import { usePublicProfile } from '@/features/users/api';
import { useTheme } from '@/theme';

/**
 * Başka bir kullanıcının profili — Sahibi: Üye 2
 * Yorumlarda ada dokununca açılır: kapak, avatar, bölüm · sınıf, rol ve görev rozetleri, ilgi
 * alanları ve yayındaki yorumları. E-posta gibi kişisel bilgiler gösterilmez.
 */
export default function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const profile = usePublicProfile(id);
  const comments = useUserComments(id);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.set(e.contentOffset.y);
  });

  const header = <Stack.Screen options={{ headerShown: false }} />;

  if (profile.isPending) {
    return (
      <View style={[styles.flex, { backgroundColor: colors.background }]}>
        {header}
        <Skeleton height={190} radius={0} />
        <View style={{ padding: spacing.lg, gap: spacing.md, marginTop: -42 }}>
          <Skeleton width={90} height={90} radius={45} />
          <Skeleton width="60%" height={24} />
          <Skeleton width="45%" height={16} />
        </View>
      </View>
    );
  }

  if (profile.isError) {
    const missing = profile.error instanceof ApiClientError && profile.error.status === 404;
    return (
      <View
        style={[
          styles.flex,
          styles.center,
          { backgroundColor: colors.background, paddingTop: insets.top },
        ]}
      >
        {header}
        {missing ? (
          <EmptyState
            title={t('users.profile.notFound')}
            description={t('users.profile.notFoundText')}
            actionLabel={t('common.back')}
            onAction={() => router.back()}
          />
        ) : (
          <ErrorState message={profile.error.message} onRetry={() => profile.refetch()} />
        )}
      </View>
    );
  }

  const user = profile.data;
  const items = comments.data?.items ?? [];

  return (
    <Animated.ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}
      onScroll={onScroll}
      scrollEventThrottle={16}
      refreshControl={
        <RefreshControl
          refreshing={profile.isRefetching}
          onRefresh={() => {
            void profile.refetch();
            void comments.refetch();
          }}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      {header}
      <ProfileHeader profile={user} scrollY={scrollY} editable={false} />

      <View style={{ marginTop: spacing.xl, gap: spacing.sm, paddingHorizontal: spacing.lg }}>
        <AppText
          variant="small"
          muted
          accessibilityRole="header"
          style={{ letterSpacing: 0.8, paddingHorizontal: spacing.xs }}
        >
          {`${t('users.profile.comments').toLocaleUpperCase('tr-TR')} · ${user.commentCount}`}
        </AppText>
        {comments.isPending ? (
          <Card>
            <Skeleton />
            <Skeleton width="70%" />
          </Card>
        ) : items.length === 0 ? (
          <EmptyState
            title={t('users.profile.noComments')}
            description={t('users.profile.noCommentsText')}
          />
        ) : (
          <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
            {items.map((comment, i) => (
              <Fragment key={comment.id}>
                {i > 0 ? (
                  <View style={[styles.divider, { backgroundColor: colors.border }]} />
                ) : null}
                <Pressable
                  accessibilityRole="link"
                  disabled={!comment.target}
                  onPress={() => comment.target && router.push(comment.target.route as Href)}
                  style={{ paddingVertical: spacing.md, gap: 2 }}
                >
                  <View style={[styles.row, { gap: spacing.sm }]}>
                    <AppText variant="label" numberOfLines={1} style={styles.flex}>
                      {comment.target?.title ?? t('comments.removedTarget')}
                    </AppText>
                    <AppText variant="caption" muted>
                      {formatRelativeTr(comment.createdAt)}
                    </AppText>
                  </View>
                  {comment.rating !== null ? (
                    <Rating value={comment.rating} size={12} showValue={false} />
                  ) : null}
                  {comment.body ? (
                    <AppText muted numberOfLines={3}>
                      {comment.body}
                    </AppText>
                  ) : null}
                </Pressable>
              </Fragment>
            ))}
          </Card>
        )}
        {comments.hasNextPage ? (
          <Button
            variant="text"
            label={t('common.loadMore')}
            loading={comments.isFetchingNextPage}
            onPress={() => void comments.fetchNextPage()}
          />
        ) : null}
      </View>
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  divider: { height: 1 },
});
