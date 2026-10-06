import { SEARCH_RULES } from '@kampus/shared';
import { type Href, useRouter } from 'expo-router';
import { ChevronLeft, ChevronRight, Clock, SearchX, X } from 'lucide-react-native';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Button,
  Chip,
  EmptyState,
  ErrorState,
  FadeSwap,
  FilterChips,
  IconButton,
  SearchBar,
  Skeleton,
} from '@/components/ui';
import { usePreferences } from '@/core/preferences';
import {
  type SearchHit,
  type SearchResult,
  type SearchType,
  useSearch,
} from '@/features/search/api';
import { SearchResultRow } from '@/features/search/search-result-row';
import { useDebouncedValue } from '@/features/search/use-debounced-value';
import { useTheme } from '@/theme';

/**
 * Arama — Sahibi: Üye 1 · Tasarım: design/make/src/kampus/Inbox.tsx → Search
 * Boşken son aramalar ve öneriler; yazınca (300 ms bekleyip) bütün modüllerde arar.
 * Sonuçlar türe göre gruplanır; çiple tek türe süzülür. Yeni modüller API tarafında eklendikçe
 * burada kendiliğinden görünür.
 */
export default function SearchScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const addRecentSearch = usePreferences((state) => state.addRecentSearch);
  const [text, setText] = useState('');
  const [type, setType] = useState<SearchType | undefined>();
  const query = useDebouncedValue(text.trim(), 300);
  const ready = query.length >= SEARCH_RULES.QUERY_MIN;

  const all = useSearch(ready ? query : '');
  const filtered = useSearch(ready && type ? query : '', type);
  const shown = type ? filtered : all;

  const change = (value: string) => {
    setText(value);
    if (!value.trim()) setType(undefined);
  };

  const openHit = (hit: SearchHit) => {
    addRecentSearch(query);
    if (hit.url) void Linking.openURL(hit.url);
    else if (hit.route?.startsWith('/')) router.push(hit.route as Href);
  };

  const types = all.data?.groups.map((group) => group.type) ?? [];
  const chipTypes = [undefined, ...types];

  const renderResults = () => {
    if (shown.isError) {
      return <ErrorState message={shown.error.message} onRetry={() => void shown.refetch()} />;
    }
    if (!shown.data) return <ResultsSkeleton />;
    if (shown.data.groups.length === 0) {
      return (
        <EmptyState
          icon={SearchX}
          title={t('search.noResultsTitle', { query })}
          description={t('search.noResultsText')}
          actionLabel={t('search.clearSearch')}
          onAction={() => change('')}
        />
      );
    }
    return (
      <FadeSwap value={shown.data}>
        {(data: SearchResult) => (
          <>
            {data.groups.map((group) => (
              <View key={group.type}>
                <GroupTitle
                  right={
                    !type ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${t(`search.types.${group.type}`)}, ${t('search.seeAll')}`}
                        hitSlop={12}
                        onPress={() => setType(group.type)}
                        style={styles.seeAll}
                      >
                        <AppText variant="small" style={{ color: colors.primary }}>
                          {group.total > group.items.length
                            ? t('search.moreResults', { count: group.total - group.items.length })
                            : t('search.seeAll')}
                        </AppText>
                        <ChevronRight size={14} color={colors.primary} />
                      </Pressable>
                    ) : null
                  }
                >
                  {t(`search.types.${group.type}`)}
                </GroupTitle>
                {group.items.map((hit) => (
                  <SearchResultRow
                    key={hit.id}
                    hit={hit}
                    type={group.type}
                    query={data.query}
                    onPress={() => openHit(hit)}
                  />
                ))}
              </View>
            ))}
          </>
        )}
      </FadeSwap>
    );
  };

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + spacing.sm,
            paddingBottom: spacing.md,
            paddingLeft: spacing.sm,
            paddingRight: spacing.lg,
            gap: spacing.xs,
            borderColor: colors.border,
          },
        ]}
      >
        <IconButton
          icon={ChevronLeft}
          tone="plain"
          label={t('common.back')}
          onPress={() => router.back()}
        />
        <View style={styles.flex}>
          <SearchBar
            autoFocus
            placeholder={t('search.placeholder')}
            value={text}
            onChangeText={change}
            onSubmitEditing={() => ready && addRecentSearch(query)}
          />
        </View>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl, flexGrow: 1 }}
      >
        {!text.trim() ? (
          <Suggestions onPick={change} />
        ) : !ready ? (
          <AppText muted style={{ padding: spacing.lg }}>
            {t('search.tooShort')}
          </AppText>
        ) : (
          <>
            {types.length > 1 ? (
              <View style={{ paddingTop: spacing.md }}>
                <FilterChips
                  items={chipTypes.map((x) => (x ? t(`search.types.${x}`) : t('search.all')))}
                  value={Math.max(0, chipTypes.indexOf(type))}
                  onChange={(i) => setType(chipTypes[i])}
                />
              </View>
            ) : null}
            {renderResults()}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function GroupTitle({ children, right }: { children: string; right?: ReactNode }) {
  const { spacing } = useTheme();
  return (
    <View
      style={[
        styles.groupTitle,
        { paddingHorizontal: spacing.lg, paddingTop: spacing.xl - 4, paddingBottom: spacing.sm },
      ]}
    >
      <AppText variant="small" muted accessibilityRole="header" style={styles.upper}>
        {children}
      </AppText>
      {right}
    </View>
  );
}

/** Boş arama: son aramalar ve öneriler */
function Suggestions({ onPick }: { onPick: (query: string) => void }) {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  const { recentSearches, removeRecentSearch, clearRecentSearches } = usePreferences();
  const suggestions = t('search.suggestionList', { returnObjects: true }) as string[];

  return (
    <View>
      <GroupTitle
        right={
          recentSearches.length > 0 ? (
            <Button variant="text" label={t('common.clear')} onPress={clearRecentSearches} />
          ) : null
        }
      >
        {t('search.recent')}
      </GroupTitle>
      {recentSearches.length > 0 ? (
        recentSearches.map((item) => (
          <View key={item} style={styles.recentRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => onPick(item)}
              style={[styles.recentText, { paddingLeft: spacing.lg, gap: spacing.md }]}
            >
              <Clock size={18} color={colors.textMuted} />
              <AppText numberOfLines={1} style={styles.flex}>
                {item}
              </AppText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('search.removeRecent', { query: item })}
              onPress={() => removeRecentSearch(item)}
              style={[styles.remove, { marginRight: spacing.sm }]}
            >
              <X size={16} color={colors.textMuted} />
            </Pressable>
          </View>
        ))
      ) : (
        <AppText muted style={{ paddingHorizontal: spacing.lg }}>
          {t('search.noRecent')}
        </AppText>
      )}

      <GroupTitle>{t('search.suggestions')}</GroupTitle>
      <View style={[styles.chips, { paddingHorizontal: spacing.lg, gap: spacing.sm }]}>
        {suggestions.map((item) => (
          <Chip key={item} label={item} onPress={() => onPick(item)} />
        ))}
      </View>
    </View>
  );
}

function ResultsSkeleton() {
  const { t } = useTranslation();
  const { spacing, radius } = useTheme();
  return (
    <View
      accessibilityLabel={t('common.loading')}
      style={{ padding: spacing.lg, paddingTop: spacing.xl, gap: spacing.xl - 4 }}
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <View key={i} style={[styles.recentRow, { gap: spacing.md }]}>
          <Skeleton width={44} height={44} radius={radius.md} />
          <View style={[styles.flex, { gap: spacing.sm }]}>
            <Skeleton width="70%" />
            <Skeleton width="40%" height={12} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  groupTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  upper: { textTransform: 'uppercase', letterSpacing: 0.8 },
  seeAll: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  recentRow: { flexDirection: 'row', alignItems: 'center' },
  recentText: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center' },
  remove: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
});
