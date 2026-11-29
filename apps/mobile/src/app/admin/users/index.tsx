import { useRouter } from 'expo-router';
import { UserRound, Users } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Badge,
  EmptyState,
  ErrorState,
  ListGroup,
  ListRow,
  SearchBar,
  Skeleton,
  TopBar,
} from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import { type AdminUser, useAdminUsers } from '@/features/roles/api';
import { useDebouncedValue } from '@/features/search/use-debounced-value';
import { useTheme } from '@/theme';

/**
 * Üyeler — Sahibi: Üye 2 (yalnız yönetici)
 * Ad, e-posta veya kullanıcı adıyla arama; dokununca rol, görev ve askıya alma ekranı açılır.
 */
export default function AdminUsersScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const [search, setSearch] = useState('');
  const query = useAdminUsers(useDebouncedValue(search.trim()));
  const refresh = usePullToRefresh(query.refetch);

  const empty = query.isPending ? (
    <View accessibilityLabel={t('common.loading')} style={{ gap: spacing.sm }}>
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} height={64} />
      ))}
    </View>
  ) : query.isError ? (
    <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
  ) : (
    <EmptyState
      icon={Users}
      title={t('users.admin.emptyTitle')}
      description={t('users.admin.emptyText')}
    />
  );

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar title={t('users.admin.title')} />
      <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
        <SearchBar placeholder={t('users.admin.search')} value={search} onChangeText={setSearch} />
      </View>
      <FlatList
        data={query.data?.items ?? []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <UserRow user={item} />}
        ListHeaderComponent={
          query.data && query.data.total > 0 ? (
            <AppText variant="small" muted style={{ paddingBottom: spacing.sm }}>
              {t('users.admin.count', { count: query.data.total })}
            </AppText>
          ) : null
        }
        ItemSeparatorComponent={Gap}
        ListEmptyComponent={empty}
        keyboardShouldPersistTaps="handled"
        onEndReached={() => {
          if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
        }}
        onEndReachedThreshold={0.4}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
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

function UserRow({ user }: { user: AdminUser }) {
  const { t } = useTranslation();
  const router = useRouter();
  const roles = user.roles
    .filter((role) => role !== 'STUDENT')
    .map((role) => t(`roles.names.${role}`));
  return (
    <ListGroup>
      <ListRow
        icon={UserRound}
        tone={user.suspendedAt ? 'danger' : roles.length > 0 ? 'primary' : 'neutral'}
        title={user.fullName}
        subtitle={[user.email, ...roles, ...user.duties].join(' · ')}
        trailing={
          user.suspendedAt ? (
            <Badge label={t('users.admin.suspended')} tone="danger" />
          ) : !user.isEmailVerified ? (
            <Badge label={t('users.admin.unverified')} tone="warning" />
          ) : undefined
        }
        onPress={() => router.push({ pathname: '/admin/users/[id]', params: { id: user.id } })}
      />
    </ListGroup>
  );
}

function Gap() {
  const { spacing } = useTheme();
  return <View style={{ height: spacing.sm }} />;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
