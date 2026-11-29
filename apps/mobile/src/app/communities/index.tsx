import { useRouter } from 'expo-router';
import { SearchX, UsersRound } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Appear,
  Button,
  EmptyState,
  ErrorState,
  FilterChips,
  ListGroup,
  SearchBar,
  TopBar,
} from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import { useAuth } from '@/core/auth/use-auth';
import { type CommunityCategory, useCommunities } from '@/features/communities/api';
import { CommunityRow, CommunityRowSkeleton } from '@/features/communities/community-row';
import { useDebouncedValue } from '@/features/search/use-debounced-value';
import { useTheme } from '@/theme';

type Filter = 'all' | 'following' | CommunityCategory;
const CATEGORIES: CommunityCategory[] = [
  'TECHNOLOGY',
  'ARTS',
  'SPORTS',
  'NATURE',
  'CULTURE',
  'ACADEMIC',
  'SOCIAL',
  'GAMES',
];

/** Topluluklar — Sahibi: Üye 3 · Tasarım: design/make/src/kampus/Events.tsx → Communities */
export default function CommunitiesScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const { isSignedIn } = useAuth();
  const [text, setText] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const search = useDebouncedValue(text.trim(), 300);
  const query = useCommunities({
    search: search || undefined,
    following: filter === 'following' || undefined,
    category: filter !== 'all' && filter !== 'following' ? filter : undefined,
  });
  const refresh = usePullToRefresh(query.refetch);

  const filters: Filter[] = ['all', ...(isSignedIn ? (['following'] as const) : []), ...CATEGORIES];
  const labelOf = (f: Filter) =>
    f === 'all'
      ? t('communities.all')
      : f === 'following'
        ? t('communities.followingFilter')
        : t(`communities.categories.${f}`);

  const renderBody = () => {
    if (query.isPending) {
      return (
        <ListGroup>
          {[0, 1, 2, 3, 4].map((i) => (
            <CommunityRowSkeleton key={i} />
          ))}
        </ListGroup>
      );
    }
    if (query.isError) {
      return <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />;
    }
    if (query.data.length === 0) {
      return filter === 'following' && !search ? (
        <EmptyState
          icon={UsersRound}
          title={t('communities.emptyFollowingTitle')}
          description={t('communities.emptyFollowingText')}
          actionLabel={t('communities.all')}
          onAction={() => setFilter('all')}
        />
      ) : (
        <EmptyState
          icon={SearchX}
          title={t('communities.emptyTitle', { query: search || labelOf(filter) })}
          description={t('communities.emptyText')}
        />
      );
    }
    return (
      <View style={{ gap: spacing.md }}>
        <Appear>
          <ListGroup>
            {query.data.map((community) => (
              <CommunityRow
                key={community.id}
                community={community}
                onPress={() =>
                  router.push({ pathname: '/communities/[id]', params: { id: community.id } })
                }
              />
            ))}
          </ListGroup>
        </Appear>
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
      <TopBar title={t('communities.title')} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl, flexGrow: 1 }}
        refreshControl={
          <RefreshControl {...refresh} tintColor={colors.primary} colors={[colors.primary]} />
        }
      >
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
          <SearchBar placeholder={t('communities.search')} value={text} onChangeText={setText} />
        </View>
        <View style={{ paddingVertical: spacing.md }}>
          <FilterChips
            items={filters.map(labelOf)}
            value={filters.indexOf(filter)}
            onChange={(i) => setFilter(filters[i] ?? 'all')}
          />
        </View>
        <View style={{ paddingHorizontal: spacing.lg, flexGrow: 1 }}>{renderBody()}</View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
