import { formatRelativeTr } from '@kampus/shared';
import { type Href, useRouter } from 'expo-router';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, Button, Card, Rating } from '@/components/ui';
import { useTheme } from '@/theme';
import { useMyComments } from './api';

const PREVIEW = 2;

/** Profilde "Yorumlarım": son iki yorum ve "Tümü". Hiç yorum yoksa görünmez. Sahibi: Üye 6 */
export function MyCommentsSection() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors, spacing } = useTheme();
  const mine = useMyComments();
  if (!mine.data || mine.data.total === 0) return null;
  const items = mine.data.items.slice(0, PREVIEW);
  return (
    <View style={{ gap: spacing.sm, paddingHorizontal: spacing.lg }}>
      <View style={[styles.row, { paddingHorizontal: spacing.xs }]}>
        <AppText
          variant="small"
          muted
          accessibilityRole="header"
          style={[styles.flex, { textTransform: 'uppercase', letterSpacing: 0.8 }]}
        >
          {`${t('comments.mineTitle')} · ${mine.data.total}`}
        </AppText>
        <Button
          variant="text"
          label={t('comments.seeAll')}
          onPress={() => router.push('/comments/mine')}
        />
      </View>
      <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
        {items.map((comment, i) => (
          <Fragment key={comment.id}>
            {i > 0 ? <View style={[styles.divider, { backgroundColor: colors.border }]} /> : null}
            <Pressable
              accessibilityRole="link"
              onPress={() => router.push((comment.target?.route ?? '/comments/mine') as Href)}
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
                <AppText muted numberOfLines={2}>
                  {comment.body}
                </AppText>
              ) : null}
            </Pressable>
          </Fragment>
        ))}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  divider: { height: 1 },
});
