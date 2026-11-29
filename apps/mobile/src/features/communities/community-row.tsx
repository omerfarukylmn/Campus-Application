import { ChevronRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, Avatar, Badge, Skeleton } from '@/components/ui';
import { useTheme } from '@/theme';
import type { CommunitySummary } from './api';

/** Topluluk satırı (ListGroup içinde): baş harfler, ad, kategori · takipçi, durum rozeti */
export function CommunityRow({
  community: c,
  onPress,
}: {
  community: CommunitySummary;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  const subtitle = `${t(`communities.categories.${c.category}`)} · ${t('communities.followers', {
    count: c.followerCount,
  })}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${c.name}, ${subtitle}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { paddingHorizontal: spacing.lg, gap: spacing.md },
        pressed && { backgroundColor: colors.surfaceMuted },
      ]}
    >
      <Avatar name={c.name} uri={c.logoUrl} size={44} />
      <View style={styles.text}>
        <AppText variant="label" numberOfLines={1}>
          {c.name}
        </AppText>
        <AppText variant="caption" muted numberOfLines={1}>
          {subtitle}
        </AppText>
      </View>
      {c.canManage || c.following ? (
        // Rozet kendi satırında üste yaslanır; kutu içinde dikey ortalanır
        <View>
          <Badge
            label={t(c.canManage ? 'communities.managingBadge' : 'communities.followingBadge')}
            tone={c.canManage ? 'primary' : 'success'}
          />
        </View>
      ) : (
        <ChevronRight size={20} color={colors.textMuted} />
      )}
    </Pressable>
  );
}

export function CommunityRowSkeleton() {
  const { spacing } = useTheme();
  return (
    <View style={[styles.row, { paddingHorizontal: spacing.lg, gap: spacing.md }]}>
      <Skeleton width={44} height={44} radius={22} />
      <View style={[styles.text, { gap: spacing.sm }]}>
        <Skeleton width="60%" />
        <Skeleton width="35%" height={12} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 72, flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
});
