import { formatDateTr } from '@kampus/shared';
import { useRouter } from 'expo-router';
import {
  CheckCircle2,
  Eye,
  MoreVertical,
  Package,
  Pencil,
  RotateCcw,
  Trash2,
} from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Appear,
  Badge,
  Button,
  Card,
  Dialog,
  EmptyState,
  ErrorState,
  IconButton,
  ListGroup,
  ListRow,
  Photo,
  Sheet,
  Skeleton,
  Tabs,
  TopBar,
  type Tone,
  useSnackbar,
} from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import {
  type ListingStatus,
  type MyListing,
  type MyListingsState,
  useCloseListing,
  useDeleteListing,
  useMyListings,
  useRepublishListing,
} from '@/features/listings/api';
import { listingPrice } from '@/features/listings/format';
import { LISTING_KIND_ICON } from '@/features/listings/kind';
import { useTheme } from '@/theme';

const THUMB = 88;
const STATUS_TONE: Record<ListingStatus, Tone> = {
  ACTIVE: 'success',
  CLOSED: 'neutral',
  EXPIRED: 'warning',
  REMOVED: 'danger',
};

/**
 * İlanlarım — Sahibi: Üye 7 · Tasarım: design/make/src/kampus/Ads.tsx → MyAds
 * Aktif / Kapanmış sekmeleri; satıldı olarak işaretle (onaylı), yeniden yayınla, düzenle, sil.
 */
export default function MyListingsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const snackbar = useSnackbar();
  const { colors, spacing } = useTheme();
  const [tab, setTab] = useState<MyListingsState>('active');
  const active = useMyListings('active');
  const closed = useMyListings('closed');
  const query = tab === 'active' ? active : closed;
  const refresh = usePullToRefresh(query.refetch);
  const close = useCloseListing();
  const republish = useRepublishListing();
  const remove = useDeleteListing();
  const [closing, setClosing] = useState<MyListing | null>(null);
  const [options, setOptions] = useState<MyListing | null>(null);
  const [deleting, setDeleting] = useState<MyListing | null>(null);

  const run = (promise: Promise<unknown>, done: string) =>
    promise.then(
      () => snackbar.show(done),
      (error: Error) => snackbar.show(error.message),
    );

  const renderBody = () => {
    if (query.isPending) {
      return (
        <View style={{ gap: spacing.md }}>
          {[0, 1, 2].map((i) => (
            <Card key={i} style={[styles.row, { gap: spacing.md }]}>
              <Skeleton width={THUMB} height={THUMB} />
              <View style={[styles.flex, { gap: spacing.sm }]}>
                <Skeleton width="80%" />
                <Skeleton width="35%" />
                <Skeleton width="50%" height={12} />
              </View>
            </Card>
          ))}
        </View>
      );
    }
    if (query.isError) {
      return <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />;
    }
    if (query.data.items.length === 0) {
      return (
        <EmptyState
          icon={Package}
          title={
            tab === 'active' ? t('listings.my.emptyActiveTitle') : t('listings.my.emptyClosedTitle')
          }
          description={
            tab === 'active' ? t('listings.my.emptyActiveText') : t('listings.my.emptyClosedText')
          }
          actionLabel={t('listings.create')}
          onAction={() => router.push('/listings/new')}
        />
      );
    }
    return (
      <View style={{ gap: spacing.md }}>
        {query.data.items.map((listing, i) => (
          <Appear key={listing.id} index={Math.min(i, 8)}>
            <MyListingCard
              listing={listing}
              onOpen={() => router.push({ pathname: '/listings/[id]', params: { id: listing.id } })}
              onOptions={() => setOptions(listing)}
              onClose={() => setClosing(listing)}
              onRepublish={() =>
                void run(republish.mutateAsync(listing.id), t('listings.my.republished'))
              }
              busy={republish.isPending && republish.variables === listing.id}
            />
          </Appear>
        ))}
        {query.hasNextPage ? (
          <Button
            variant="text"
            label={t('common.loadMore')}
            loading={query.isFetchingNextPage}
            onPress={() => void query.fetchNextPage()}
          />
        ) : null}
      </View>
    );
  };

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar title={t('listings.my.title')} />
      <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
        <Tabs
          items={[
            ['active', `${t('listings.my.active')} · ${active.data?.total ?? 0}`],
            ['closed', `${t('listings.my.closed')} · ${closed.data?.total ?? 0}`],
          ]}
          value={tab}
          onChange={setTab}
        />
      </View>
      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: insets.bottom + spacing.xl,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl {...refresh} tintColor={colors.primary} colors={[colors.primary]} />
        }
      >
        {renderBody()}
      </ScrollView>

      <Sheet
        visible={closing !== null}
        onClose={() => setClosing(null)}
        title={closing ? t(`listings.my.markClosed.${closing.kind}`) : undefined}
        footer={
          <View style={[styles.row, { gap: spacing.sm }]}>
            <View style={styles.flex}>
              <Button
                fullWidth
                variant="outline"
                label={t('listings.my.cancel')}
                onPress={() => setClosing(null)}
              />
            </View>
            <View style={styles.flex}>
              <Button
                fullWidth
                label={t('listings.my.closeConfirm')}
                loading={close.isPending}
                onPress={() => {
                  if (!closing) return;
                  void run(close.mutateAsync(closing.id), t('listings.my.closedDone')).then(() =>
                    setClosing(null),
                  );
                }}
              />
            </View>
          </View>
        }
      >
        <AppText muted>
          {closing ? t('listings.my.closeText', { title: closing.title }) : ''}
        </AppText>
      </Sheet>

      <Sheet visible={options !== null} onClose={() => setOptions(null)} title={options?.title}>
        <ListGroup>
          {options && options.status !== 'REMOVED' ? (
            <ListRow
              icon={Pencil}
              title={t('listings.my.edit')}
              onPress={() => {
                const id = options.id;
                setOptions(null);
                router.push({ pathname: '/listings/edit/[id]', params: { id } });
              }}
            />
          ) : null}
          <ListRow
            icon={Trash2}
            tone="danger"
            title={t('listings.my.delete')}
            onPress={() => {
              setDeleting(options);
              setOptions(null);
            }}
          />
        </ListGroup>
      </Sheet>

      <Dialog
        visible={deleting !== null}
        onClose={() => setDeleting(null)}
        icon={Trash2}
        tone="danger"
        title={t('listings.my.deleteTitle')}
        description={deleting ? t('listings.my.deleteText', { title: deleting.title }) : undefined}
        actions={
          <>
            <Button
              fullWidth
              variant="outline"
              label={t('listings.my.cancel')}
              onPress={() => setDeleting(null)}
            />
            <Button
              fullWidth
              variant="danger"
              label={t('listings.my.delete')}
              loading={remove.isPending}
              onPress={() => {
                if (!deleting) return;
                void run(remove.mutateAsync(deleting.id), t('listings.my.deleted')).then(() =>
                  setDeleting(null),
                );
              }}
            />
          </>
        }
      />
    </View>
  );
}

function MyListingCard({
  listing,
  onOpen,
  onOptions,
  onClose,
  onRepublish,
  busy,
}: {
  listing: MyListing;
  onOpen: () => void;
  onOptions: () => void;
  onClose: () => void;
  onRepublish: () => void;
  busy: boolean;
}) {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const price = listingPrice(listing, t);
  const Icon = LISTING_KIND_ICON[listing.kind];
  const active = listing.status === 'ACTIVE';
  const footer = active
    ? t('listings.my.expiresOn', { date: formatDateTr(listing.expiresAt) })
    : listing.status === 'REMOVED'
      ? t('listings.my.removedReason', { reason: listing.hiddenReason ?? '' })
      : t('listings.my.closedOn', {
          date: formatDateTr(listing.closedAt ?? listing.expiresAt),
        });
  return (
    <Card onPress={onOpen} accessibilityLabel={listing.title} style={{ gap: spacing.md }}>
      <View style={[styles.row, { gap: spacing.md, alignItems: 'flex-start' }]}>
        <View
          style={[
            styles.thumb,
            {
              borderRadius: radius.md,
              backgroundColor: colors.surfaceMuted,
              opacity: active ? 1 : 0.55,
            },
          ]}
        >
          {listing.coverUrl ? (
            <Photo uri={listing.coverUrl} radius={radius.md} style={StyleSheet.absoluteFill} />
          ) : (
            <Icon size={28} color={colors.textMuted} />
          )}
        </View>
        <View style={[styles.flex, { gap: 2 }]}>
          <AppText variant="label" numberOfLines={2}>
            {listing.title}
          </AppText>
          {price ? <AppText variant="label">{price}</AppText> : null}
          <View style={[styles.row, { gap: spacing.sm, marginTop: spacing.xs }]}>
            <Badge
              label={t(`listings.statuses.${listing.status}`)}
              tone={STATUS_TONE[listing.status]}
            />
            <View style={[styles.row, { gap: 4 }]}>
              <Eye size={12} color={colors.textMuted} />
              <AppText variant="caption" muted>
                {listing.viewCount}
              </AppText>
            </View>
          </View>
        </View>
        <IconButton icon={MoreVertical} label={t('listings.my.options')} onPress={onOptions} />
      </View>
      <View
        style={[
          styles.row,
          styles.footer,
          { borderTopColor: colors.border, paddingTop: spacing.sm, gap: spacing.sm },
        ]}
      >
        <AppText variant="caption" muted numberOfLines={2} style={styles.flex}>
          {footer}
        </AppText>
        {active ? (
          <Button
            variant="text"
            icon={CheckCircle2}
            label={t(`listings.my.markClosed.${listing.kind}`)}
            onPress={onClose}
          />
        ) : listing.status !== 'REMOVED' ? (
          <Button
            variant="text"
            icon={RotateCcw}
            label={t('listings.my.republish')}
            loading={busy}
            onPress={onRepublish}
          />
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center' },
  thumb: {
    width: THUMB,
    height: THUMB,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: { borderTopWidth: StyleSheet.hairlineWidth },
});
