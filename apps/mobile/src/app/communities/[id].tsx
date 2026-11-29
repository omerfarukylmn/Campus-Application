import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  AtSign,
  CalendarClock,
  CalendarX2,
  Check,
  ListChecks,
  Mail,
  Pencil,
  Plus,
  Share2,
} from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, RefreshControl, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Appear,
  Avatar,
  Button,
  EmptyState,
  ErrorState,
  FadeSwap,
  IconButton,
  ListGroup,
  ListRow,
  Skeleton,
  Tabs,
  TopBar,
  useSnackbar,
} from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import { useAuth } from '@/core/auth/use-auth';
import { type Community, useCommunity, useToggleFollow } from '@/features/communities/api';
import { useEvents } from '@/features/events/api';
import { EventCard, EventCardSkeleton } from '@/features/events/event-card';
import { formatEventWhen } from '@/features/events/format';
import { useTheme } from '@/theme';

/**
 * Topluluk profili — Sahibi: Üye 3 · Tasarım: Events.tsx → CommunityProfile
 * Öğrenci takip eder; yönetici etkinlik oluşturur, etkinliklerini ve topluluk bilgilerini düzenler.
 */
export default function CommunityScreen() {
  const { t } = useTranslation();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const query = useCommunity(id);
  const community = query.data;

  const share = () =>
    community &&
    void Share.share({ message: t('communities.shareText', { name: community.name }) });

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar
        title={t('communities.profileTitle')}
        right={
          community ? (
            <IconButton icon={Share2} label={t('communities.share')} onPress={share} />
          ) : null
        }
      />
      {query.isPending ? (
        <ProfileSkeleton />
      ) : query.isError ? (
        <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
      ) : (
        <Profile community={query.data} onRefresh={query.refetch} />
      )}
    </View>
  );
}

function Profile({
  community: c,
  onRefresh,
}: {
  community: Community;
  onRefresh: () => Promise<unknown>;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const snackbar = useSnackbar();
  const { colors, spacing } = useTheme();
  const { isSignedIn } = useAuth();
  const follow = useToggleFollow(c.id);
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const upcoming = useEvents({ communityId: c.id });
  const past = useEvents({ communityId: c.id, scope: 'past' });
  const refresh = usePullToRefresh(() =>
    Promise.all([onRefresh(), upcoming.refetch(), past.refetch()]),
  );

  const meta = [
    t(`communities.categories.${c.category}`),
    t('communities.followers', { count: c.followerCount }),
    c.foundedYear ? t('communities.since', { year: c.foundedYear }) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const toggleFollow = () => {
    if (!isSignedIn) {
      router.push('/login');
      return;
    }
    const next = !c.following;
    follow.mutate(next, {
      onSuccess: () => next && snackbar.show(t('communities.followedToast')),
      onError: (error) => snackbar.show(error.message),
    });
  };

  return (
    <ScrollView
      contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}
      refreshControl={
        <RefreshControl {...refresh} tintColor={colors.primary} colors={[colors.primary]} />
      }
    >
      <Appear style={[styles.center, { padding: spacing.lg, gap: spacing.sm }]}>
        <Avatar name={c.name} uri={c.logoUrl} size={80} />
        <AppText variant="title" accessibilityRole="header" style={styles.centerText}>
          {c.name}
        </AppText>
        <AppText variant="caption" muted style={styles.centerText}>
          {meta}
        </AppText>
        <AppText muted style={[styles.centerText, { marginTop: spacing.xs }]}>
          {c.description}
        </AppText>
        <View style={[styles.links, { gap: spacing.sm, marginTop: spacing.xs }]}>
          {c.instagram ? (
            <Button
              variant="text"
              icon={AtSign}
              label={c.instagram}
              onPress={() => void Linking.openURL(`https://instagram.com/${c.instagram}`)}
            />
          ) : null}
          {c.contactEmail ? (
            <Button
              variant="text"
              icon={Mail}
              label={c.contactEmail}
              onPress={() => void Linking.openURL(`mailto:${c.contactEmail}`)}
            />
          ) : null}
        </View>

        <View style={[styles.actions, { gap: spacing.sm, marginTop: spacing.sm }]}>
          {c.canManage ? (
            <>
              <View style={styles.flex}>
                <Button
                  fullWidth
                  icon={Plus}
                  label={t('communities.manage.newEvent')}
                  onPress={() =>
                    router.push({ pathname: '/events/new', params: { communityId: c.id } })
                  }
                />
              </View>
              <IconButton
                icon={ListChecks}
                tone="muted"
                label={t('communities.manage.events')}
                onPress={() =>
                  router.push({ pathname: '/communities/manage/[id]', params: { id: c.id } })
                }
              />
              <IconButton
                icon={Pencil}
                tone="muted"
                label={t('communities.manage.edit')}
                onPress={() =>
                  router.push({ pathname: '/communities/edit/[id]', params: { id: c.id } })
                }
              />
            </>
          ) : (
            <View style={styles.flex}>
              <Button
                fullWidth
                variant={c.following ? 'tonal' : 'primary'}
                icon={c.following ? Check : undefined}
                label={t(c.following ? 'communities.following' : 'communities.follow')}
                onPress={toggleFollow}
              />
            </View>
          )}
        </View>
      </Appear>

      <Tabs
        items={[
          ['upcoming', t('communities.upcoming', { count: c.upcomingEventCount })],
          ['past', t('communities.past', { count: c.pastEventCount })],
        ]}
        value={tab}
        onChange={setTab}
      />

      <FadeSwap value={tab} style={{ padding: spacing.lg }}>
        {(shown) =>
          shown === 'upcoming' ? (
            upcoming.isPending ? (
              <EventCardSkeleton />
            ) : upcoming.isError ? (
              <ErrorState
                message={upcoming.error.message}
                onRetry={() => void upcoming.refetch()}
              />
            ) : upcoming.data.items.length === 0 ? (
              <EmptyState
                icon={CalendarX2}
                title={t('communities.noUpcomingTitle')}
                description={t('communities.noUpcomingText')}
              />
            ) : (
              <View style={{ gap: spacing.md }}>
                {upcoming.data.items.map((event, i) => (
                  <Appear key={event.id} index={i}>
                    <EventCard
                      event={event}
                      onPress={() =>
                        router.push({ pathname: '/events/[id]', params: { id: event.id } })
                      }
                    />
                  </Appear>
                ))}
              </View>
            )
          ) : past.data && past.data.items.length > 0 ? (
            <ListGroup>
              {past.data.items.map((event) => (
                <ListRow
                  key={event.id}
                  icon={CalendarClock}
                  tone="neutral"
                  title={event.title}
                  subtitle={formatEventWhen(event.startsAt)}
                  onPress={() =>
                    router.push({ pathname: '/events/[id]', params: { id: event.id } })
                  }
                />
              ))}
            </ListGroup>
          ) : (
            <AppText muted style={styles.centerText}>
              {past.isPending ? t('common.loading') : t('communities.noPast')}
            </AppText>
          )
        }
      </FadeSwap>
    </ScrollView>
  );
}

function ProfileSkeleton() {
  const { t } = useTranslation();
  const { spacing, radius } = useTheme();
  return (
    <View
      accessibilityLabel={t('common.loading')}
      style={[styles.center, { padding: spacing.lg, gap: spacing.md }]}
    >
      <Skeleton width={80} height={80} radius={40} />
      <Skeleton width={160} height={24} />
      <Skeleton width={220} />
      <Skeleton height={48} radius={radius.md} />
      <View style={{ alignSelf: 'stretch', marginTop: spacing.lg }}>
        <EventCardSkeleton />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center' },
  centerText: { textAlign: 'center' },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  actions: { flexDirection: 'row', alignSelf: 'stretch', alignItems: 'center' },
});
