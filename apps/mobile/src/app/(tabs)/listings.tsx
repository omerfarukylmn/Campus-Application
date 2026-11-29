import { LISTING_KINDS } from '@kampus/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Heart, Package, Plus, Search, SearchX, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import {
  AppText,
  Button,
  EmptyState,
  ErrorState,
  Fab,
  FadeSwap,
  IconButton,
  LargeTitleScreen,
  SearchBar,
  Tabs,
  useTabBarSpace,
} from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import { useAuth } from '@/core/auth/use-auth';
import { type ListingKind, listingsKeys, useListings } from '@/features/listings/api';
import { ListingsGuestSheet } from '@/features/listings/guest-sheet';
import { LISTING_KIND_ICON } from '@/features/listings/kind';
import { ListingGrid, ListingGridSkeleton } from '@/features/listings/listing-grid';
import { useTheme } from '@/theme';

/**
 * İlanlar sekmesi — Sahibi: Üye 7 · Tasarım: design/make/src/kampus/Ads.tsx → AdsTab
 * Eşya / Ev arkadaşı / Kayıp eşya sekmeleri, 2 sütunlu kartlar, arama ve kaydettiklerim. "İlan ver"
 * butonu aşağı kaydırınca ikona küçülür; misafire giriş sayfası açılır.
 */
export default function ListingsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors, spacing } = useTheme();
  const tabBar = useTabBarSpace();
  const { isSignedIn } = useAuth();
  const queryClient = useQueryClient();
  const [kind, setKind] = useState<ListingKind>('ITEM');
  const [searching, setSearching] = useState(false);
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [saved, setSaved] = useState(false);
  const [extended, setExtended] = useState(true);
  const [guestSheet, setGuestSheet] = useState(false);
  const refresh = usePullToRefresh(() =>
    queryClient.invalidateQueries({ queryKey: listingsKeys.all }),
  );

  // Yazmayı bitirince ara (her harfte istek gitmesin)
  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text]);

  const requireLogin = (action: () => void) => (isSignedIn ? action() : router.push('/login'));

  const header = (
    <View style={{ gap: spacing.md, marginBottom: spacing.lg }}>
      {searching ? (
        <SearchBar
          placeholder={t('listings.searchPlaceholder')}
          value={text}
          onChangeText={setText}
          autoFocus
        />
      ) : null}
      <Tabs
        items={LISTING_KINDS.map((value) => [value, t(`listings.kinds.${value}`)] as const)}
        value={kind}
        onChange={setKind}
      />
    </View>
  );

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <LargeTitleScreen
        title={saved ? t('listings.saved') : t('listings.title')}
        refreshing={refresh.refreshing}
        onRefresh={refresh.onRefresh}
        onScrollDirection={setExtended}
        right={
          <>
            <IconButton
              icon={searching ? X : Search}
              label={searching ? t('listings.closeSearch') : t('listings.search')}
              onPress={() => {
                if (searching) setText('');
                setSearching((s) => !s);
              }}
            />
            <IconButton
              icon={Heart}
              label={t('listings.saved')}
              color={saved ? colors.primary : undefined}
              dot={saved}
              onPress={() => requireLogin(() => setSaved((s) => !s))}
            />
            <IconButton
              icon={Package}
              label={t('listings.mine')}
              onPress={() => requireLogin(() => router.push('/listings/mine'))}
            />
          </>
        }
        header={header}
      >
        <FadeSwap value={`${kind}|${search}|${saved}`}>
          {() => (
            <Results
              kind={kind}
              search={search}
              saved={saved}
              onShowAll={() => {
                setSaved(false);
                setText('');
              }}
              onCreate={() =>
                isSignedIn
                  ? router.push({ pathname: '/listings/new', params: { kind } })
                  : setGuestSheet(true)
              }
            />
          )}
        </FadeSwap>
      </LargeTitleScreen>

      <View pointerEvents="box-none" style={[styles.fab, { right: spacing.lg, bottom: tabBar }]}>
        <Fab
          icon={Plus}
          label={t('listings.create')}
          extended={extended}
          onPress={() =>
            isSignedIn
              ? router.push({ pathname: '/listings/new', params: { kind } })
              : setGuestSheet(true)
          }
        />
      </View>
      <ListingsGuestSheet visible={guestSheet} onClose={() => setGuestSheet(false)} />
    </View>
  );
}

function Results({
  kind,
  search,
  saved,
  onShowAll,
  onCreate,
}: {
  kind: ListingKind;
  search: string;
  saved: boolean;
  onShowAll: () => void;
  onCreate: () => void;
}) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const query = useListings({ kind, search, saved });
  if (query.isPending) return <ListingGridSkeleton />;
  if (query.isError) {
    return <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />;
  }
  if (query.data.items.length === 0) {
    if (saved) {
      return (
        <EmptyState
          icon={Heart}
          title={t('listings.emptySavedTitle')}
          description={t('listings.emptySavedText')}
          actionLabel={t('listings.showAll')}
          onAction={onShowAll}
        />
      );
    }
    if (search) {
      return (
        <EmptyState
          icon={SearchX}
          title={t('listings.emptySearchTitle')}
          description={t('listings.emptySearchText')}
          actionLabel={t('listings.showAll')}
          onAction={onShowAll}
        />
      );
    }
    return (
      <EmptyState
        icon={LISTING_KIND_ICON[kind]}
        title={t(`listings.empty.${kind}.title`)}
        description={t(`listings.empty.${kind}.text`)}
        actionLabel={t('listings.create')}
        onAction={onCreate}
      />
    );
  }
  return (
    <View style={{ gap: spacing.md, paddingBottom: spacing.xxl * 2 }}>
      <AppText variant="caption" muted>
        {t('listings.count', { count: query.data.total })}
      </AppText>
      <ListingGrid listings={query.data.items} />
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
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  fab: { position: 'absolute' },
});
