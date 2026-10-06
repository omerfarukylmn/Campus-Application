import { findMatch } from '@kampus/shared';
import { ArrowUpLeft, ExternalLink } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, Photo } from '@/components/ui';
import { useTheme } from '@/theme';
import type { SearchHit, SearchType } from './api';
import { SEARCH_TYPE_ICON } from './type-style';

/** Aranan kelimeyi başlıkta vurgular (Türkçe harf duyarsız: "sinav" → "Sınav") */
function Highlight({ text, query }: { text: string; query: string }) {
  const { colors } = useTheme();
  const match = findMatch(text, query);
  if (!match) return <AppText numberOfLines={1}>{text}</AppText>;
  const [start, end] = match;
  return (
    <AppText numberOfLines={1}>
      {text.slice(0, start)}
      <AppText style={{ color: colors.primary }}>{text.slice(start, end)}</AppText>
      {text.slice(end)}
    </AppText>
  );
}

export function SearchResultRow({
  hit,
  type,
  query,
  onPress,
}: {
  hit: SearchHit;
  type: SearchType;
  query: string;
  onPress: () => void;
}) {
  const { colors, spacing, radius } = useTheme();
  const Icon = SEARCH_TYPE_ICON[type];
  const Trailing = hit.url ? ExternalLink : ArrowUpLeft;
  return (
    <Pressable
      accessibilityRole={hit.url ? 'link' : 'button'}
      accessibilityLabel={`${hit.title}, ${hit.subtitle}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { paddingHorizontal: spacing.lg, gap: spacing.md },
        pressed && { backgroundColor: colors.surfaceMuted },
      ]}
    >
      {hit.imageUrl ? (
        <Photo uri={hit.imageUrl} style={styles.thumb} radius={radius.md} />
      ) : (
        <View
          style={[styles.thumb, { borderRadius: radius.md, backgroundColor: colors.surfaceMuted }]}
        >
          <Icon size={20} color={colors.textMuted} />
        </View>
      )}
      <View style={styles.text}>
        <Highlight text={hit.title} query={query} />
        <AppText variant="caption" muted numberOfLines={1}>
          {hit.subtitle}
        </AppText>
      </View>
      <Trailing size={16} color={colors.textMuted} style={hit.url ? undefined : styles.turn} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 60, paddingVertical: 8, flexDirection: 'row', alignItems: 'center' },
  thumb: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0 },
  turn: { transform: [{ rotate: '90deg' }] },
});
