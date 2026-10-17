import { formatPriceKurus } from '@kampus/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  CalendarClock,
  CalendarPlus,
  Check,
  ChevronLeft,
  FileText,
  MapPin,
  Navigation,
  Share2,
  Users,
} from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Appear,
  Avatar,
  Badge,
  Banner,
  Button,
  Dialog,
  EmptyState,
  ErrorState,
  IconButton,
  ListGroup,
  ListRow,
  Photo,
  Skeleton,
  useSnackbar,
} from '@/components/ui';
import { ApiClientError } from '@/core/api/errors';
import { useAuth } from '@/core/auth/use-auth';
import { ReviewSection } from '@/features/comments/review-section';
import { useToggleFollow } from '@/features/communities/api';
import { type EventDetail, useAttendance, useEvent } from '@/features/events/api';
import { EVENT_CATEGORY_ICON } from '@/features/events/category';
import {
  calendarUrl,
  durationOf,
  formatEventSpan,
  formatEventWhen,
} from '@/features/events/format';
import { ManagePanel } from '@/features/events/manage-panel';
import { searchMapsUrl, walkingDirectionsUrl } from '@/features/places/format';
import { ReviewPanel } from '@/features/roles/review-panel';
import { useTheme } from '@/theme';

const COVER_HEIGHT = 260;

/**
 * Etkinlik detayı — Sahibi: Üye 3 · Tasarım: design/make/src/kampus/Events.tsx → EventDetail
 * Altta sabit çubuk: Takvime ekle + Katıl / Katılıyorsun. Topluluk yöneticisi ayrıca durum,
 * düzenle, katılımcılar ve iptal bölümünü görür. Yayındaki etkinliğin altında yorumlar (comments).
 */
export default function EventDetailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const query = useEvent(id ?? '');
  const gone = query.error instanceof ApiClientError && query.error.status === 404;

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      {query.isPending ? (
        <DetailSkeleton />
      ) : gone ? (
        <View style={[styles.flex, { paddingTop: insets.top }]}>
          <BackButton />
          <EmptyState
            icon={FileText}
            title={t('events.detailTitle')}
            description={query.error?.message}
            actionLabel={t('events.discoverAction')}
            onAction={() => router.replace('/events')}
          />
        </View>
      ) : query.isError ? (
        <View style={[styles.flex, { paddingTop: insets.top }]}>
          <BackButton />
          <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
        </View>
      ) : (
        <Detail event={query.data} />
      )}
    </View>
  );
}

function BackButton() {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <IconButton
      icon={ChevronLeft}
      tone="surface"
      label={t('common.back')}
      onPress={() => router.back()}
    />
  );
}

function Detail({ event }: { event: EventDetail }) {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing, radius } = useTheme();
  const { isSignedIn } = useAuth();
  const follow = useToggleFollow(event.community.id);
  // Ekran açıldığı an; her çizimde saat okunmasın (React Compiler saflık kuralı)
  const [openedAt] = useState(Date.now);
  const ended = Date.parse(event.endsAt) <= openedAt;
  const joinable = event.status === 'APPROVED' && !event.cancelledAt && !ended;
  const CategoryIcon = EVENT_CATEGORY_ICON[event.category];
  const duration = durationOf(event.startsAt, event.endsAt);
  const spotsLeft = event.capacity ? Math.max(0, event.capacity - event.attendeeCount) : null;

  const share = () =>
    void Share.share({
      message: t('events.shareText', {
        title: event.title,
        when: formatEventWhen(event.startsAt),
        location: event.location,
      }),
    });

  const meta = [
    event.priceKurus ? formatPriceKurus(event.priceKurus) : t('events.free'),
    event.capacity ? t('events.capacity', { count: event.capacity }) : t('events.noLimit'),
  ].join(' · ');

  return (
    <>
      <ScrollView
        contentContainerStyle={{ paddingBottom: (joinable ? 96 : spacing.xl) + insets.bottom }}
      >
        <View style={{ height: COVER_HEIGHT + insets.top }}>
          {event.coverUrl ? (
            <Photo
              uri={event.coverUrl}
              alt={event.title}
              radius={0}
              style={StyleSheet.absoluteFill}
            />
          ) : (
            <View
              style={[
                StyleSheet.absoluteFill,
                styles.center,
                { backgroundColor: colors.primaryContainer },
              ]}
            >
              <CategoryIcon size={64} strokeWidth={1.5} color={colors.onPrimaryContainer} />
            </View>
          )}
          <View
            style={[
              styles.overlay,
              { top: insets.top + spacing.sm, left: spacing.sm, right: spacing.sm },
            ]}
          >
            <BackButton />
            <IconButton icon={Share2} tone="surface" label={t('events.share')} onPress={share} />
          </View>
        </View>

        <View style={{ padding: spacing.lg, gap: spacing.lg }}>
          <Appear index={0} style={{ gap: spacing.md }}>
            <View style={[styles.row, { gap: spacing.sm }]}>
              <Badge label={t(`events.categories.${event.category}`)} icon={CategoryIcon} />
              <AppText variant="caption" muted style={styles.flex} numberOfLines={1}>
                {meta}
              </AppText>
            </View>
            <AppText variant="title" accessibilityRole="header">
              {event.title}
            </AppText>
            <View style={[styles.row, { gap: spacing.md }]}>
              <Pressable
                accessibilityRole="link"
                onPress={() =>
                  router.push({ pathname: '/communities/[id]', params: { id: event.community.id } })
                }
                style={[styles.row, styles.flex, { gap: spacing.md }]}
              >
                <Avatar name={event.community.name} uri={event.community.logoUrl} />
                <View style={styles.flex}>
                  <AppText variant="label" numberOfLines={1}>
                    {event.community.name}
                  </AppText>
                  <AppText variant="caption" muted>
                    {t('events.followers', { count: event.community.followerCount })}
                  </AppText>
                </View>
              </Pressable>
              {isSignedIn && !event.community.canManage ? (
                <Button
                  variant={event.community.following ? 'tonal' : 'outline'}
                  icon={event.community.following ? Check : undefined}
                  label={t(event.community.following ? 'events.following' : 'events.follow')}
                  onPress={() => follow.mutate(!event.community.following)}
                />
              ) : null}
            </View>
          </Appear>

          {event.cancelledAt ? (
            <Banner
              tone="danger"
              message={t('events.cancelledBanner', { reason: event.cancelReason ?? '' })}
            />
          ) : ended ? (
            <Banner tone="neutral" message={t('events.ended')} />
          ) : null}

          {event.canManage ? <ManagePanel event={event} /> : null}
          <ReviewPanel kind="events" id={event.id} status={event.status} />

          <Appear index={1}>
            <ListGroup>
              <ListRow
                icon={CalendarClock}
                title={formatEventWhen(event.startsAt)}
                subtitle={`${formatEventSpan(event.startsAt, event.endsAt)} · ${t(
                  'events.duration',
                  {
                    text: t(`events.${duration.key}`, { count: duration.count }),
                  },
                )}`}
              />
              <ListRow
                icon={Users}
                title={t('events.going', { count: event.attendeeCount })}
                subtitle={
                  spotsLeft === null
                    ? t('events.noLimit')
                    : spotsLeft > 0
                      ? t('events.spotsLeft', { count: spotsLeft })
                      : t('events.full')
                }
              />
              <ListRow
                icon={MapPin}
                title={event.location}
                subtitle={event.place ? t('events.showOnMap') : t('events.searchOnMap')}
                onPress={() =>
                  event.place
                    ? router.push({ pathname: '/places/[id]', params: { id: event.place.id } })
                    : void Linking.openURL(searchMapsUrl(event.location))
                }
                trailing={
                  <IconButton
                    icon={Navigation}
                    tone="muted"
                    color={colors.primary}
                    label={t('events.directions')}
                    onPress={() =>
                      void Linking.openURL(
                        event.place
                          ? walkingDirectionsUrl(event.place)
                          : searchMapsUrl(event.location),
                      )
                    }
                  />
                }
              />
            </ListGroup>
          </Appear>

          <Appear index={2} style={{ gap: spacing.sm }}>
            <AppText variant="heading" accessibilityRole="header">
              {t('events.description')}
            </AppText>
            <AppText muted selectable>
              {event.description}
            </AppText>
          </Appear>

          {event.status === 'APPROVED' ? (
            <Appear index={3}>
              <ReviewSection target={{ type: 'EVENT', id: event.id }} title={event.title} />
            </Appear>
          ) : null}
        </View>
      </ScrollView>

      {joinable ? (
        <View
          style={[
            styles.footer,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              paddingHorizontal: spacing.lg,
              paddingTop: spacing.md,
              paddingBottom: Math.max(insets.bottom, spacing.md),
              gap: spacing.sm,
              borderTopLeftRadius: radius.lg,
              borderTopRightRadius: radius.lg,
            },
          ]}
        >
          <Button
            variant="tonal"
            icon={CalendarPlus}
            label={t('events.addToCalendar')}
            onPress={() => void Linking.openURL(calendarUrl(event))}
          />
          <View style={styles.flex}>
            <JoinButton event={event} full={spotsLeft === 0} />
          </View>
        </View>
      ) : null}
    </>
  );
}

function JoinButton({ event, full }: { event: EventDetail; full: boolean }) {
  const { t } = useTranslation();
  const router = useRouter();
  const snackbar = useSnackbar();
  const { isSignedIn } = useAuth();
  const attendance = useAttendance(event.id);
  const [confirm, setConfirm] = useState(false);

  if (!isSignedIn) {
    return <Button fullWidth label={t('events.guestJoin')} onPress={() => router.push('/login')} />;
  }
  if (event.attending) {
    return (
      <>
        <Button
          fullWidth
          variant="tonal"
          icon={Check}
          label={t('events.joined')}
          onPress={() => setConfirm(true)}
        />
        <Dialog
          visible={confirm}
          onClose={() => setConfirm(false)}
          title={t('events.leaveTitle')}
          description={t('events.leaveText')}
          actions={
            <>
              <Button
                fullWidth
                variant="tonal"
                label={t('events.keep')}
                onPress={() => setConfirm(false)}
              />
              <Button
                fullWidth
                variant="danger"
                label={t('events.leaveConfirm')}
                loading={attendance.isPending}
                onPress={() =>
                  attendance.mutate(false, {
                    onSuccess: () => {
                      setConfirm(false);
                      snackbar.show(t('events.leftToast'));
                    },
                    onError: (error) => snackbar.show(error.message),
                  })
                }
              />
            </>
          }
        />
      </>
    );
  }
  return (
    <Button
      fullWidth
      label={full ? t('events.full') : t('events.join')}
      disabled={full}
      loading={attendance.isPending}
      onPress={() =>
        attendance.mutate(true, {
          onSuccess: () => snackbar.show(t('events.joinedToast')),
          onError: (error) => snackbar.show(error.message),
        })
      }
    />
  );
}

function DetailSkeleton() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { spacing, radius } = useTheme();
  return (
    <View accessibilityLabel={t('common.loading')}>
      <Skeleton height={COVER_HEIGHT + insets.top} radius={0} />
      <View style={{ padding: spacing.lg, gap: spacing.md }}>
        <Skeleton width={112} height={24} />
        <Skeleton width="80%" height={28} />
        <Skeleton height={64} radius={radius.lg} />
        <Skeleton />
        <Skeleton width="85%" />
        <Skeleton width="65%" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  overlay: { position: 'absolute', flexDirection: 'row', justifyContent: 'space-between' },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    borderTopWidth: 1,
  },
});
