import { formatRelativeTr } from '@kampus/shared';
import { EyeOff, Flag, MessageCircle, Pencil, ThumbsUp, Trash2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, Avatar, Rating, Skeleton } from '@/components/ui';
import { useTheme } from '@/theme';
import type { Comment } from './api';
import { ItemAction } from './item-action';
import { type ReplyActions, ReplyThread } from './reply-thread';

export interface ReviewItemActions {
  onHelpful?: () => void;
  onReport?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onReply?: () => void;
  /** Ada ya da fotoğrafa dokununca profil sayfası */
  onAuthorPress?: () => void;
  /** Yalnızca moderatör ve yönetici: yayından kaldır */
  onHide?: () => void;
  /** Cevaplardaki eylemler; verilmezse cevaplar gösterilmez */
  replies?: ReplyActions;
}

/**
 * Tek yorum — Tasarım: design/make/src/kampus/m3.tsx → ReviewItem
 * Avatar, ad, yıldızlar, zaman, metin ve etiketler. Altta "Cevapla"; başkasının yorumunda
 * "Faydalı (n)" ve "Şikayet et", kendi yorumunda "Düzenle" ve "Sil"; moderatörde "Kaldır".
 * Ada dokununca yazarın profili açılır; cevaplar yorumun altında girintili listelenir.
 */
export function ReviewItem({ comment, ...actions }: { comment: Comment } & ReviewItemActions) {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const name = comment.mine
    ? `${comment.author.fullName} · ${t('comments.you')}`
    : comment.author.fullName;
  return (
    <View style={{ paddingVertical: spacing.lg, gap: spacing.sm }}>
      <View style={[styles.row, { gap: spacing.md }]}>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={t('comments.openProfile', { name: comment.author.fullName })}
          disabled={!actions.onAuthorPress}
          onPress={actions.onAuthorPress}
          style={[styles.row, styles.flex, { gap: spacing.md }]}
        >
          <Avatar name={comment.author.fullName} uri={comment.author.avatarUrl} />
          <View style={styles.flex}>
            <AppText variant="label" numberOfLines={1}>
              {name}
            </AppText>
            {comment.rating !== null ? (
              <Rating value={comment.rating} size={12} showValue={false} />
            ) : comment.author.departmentName ? (
              <AppText variant="caption" muted numberOfLines={1}>
                {comment.author.departmentName}
              </AppText>
            ) : null}
          </View>
        </Pressable>
        <AppText variant="caption" muted>
          {formatRelativeTr(comment.createdAt)}
          {comment.edited ? ` · ${t('comments.edited')}` : ''}
        </AppText>
      </View>

      {comment.body ? <AppText selectable>{comment.body}</AppText> : null}

      {comment.tags.length > 0 ? (
        <View style={[styles.wrap, { gap: spacing.xs }]}>
          {comment.tags.map((tag) => (
            <View
              key={tag}
              style={{
                backgroundColor: colors.surfaceMuted,
                borderRadius: radius.pill,
                paddingHorizontal: spacing.sm,
                paddingVertical: 2,
              }}
            >
              <AppText variant="small" muted>
                {t(`comments.tags.${tag}`, { defaultValue: tag })}
              </AppText>
            </View>
          ))}
        </View>
      ) : null}

      <View style={[styles.row, styles.wrap, { marginLeft: -spacing.md }]}>
        {actions.onReply ? (
          <ItemAction
            icon={MessageCircle}
            label={t('comments.reply.action')}
            onPress={actions.onReply}
          />
        ) : null}
        {comment.mine ? (
          <>
            {actions.onEdit ? (
              <ItemAction icon={Pencil} label={t('comments.edit')} onPress={actions.onEdit} />
            ) : null}
            {actions.onDelete ? (
              <ItemAction icon={Trash2} label={t('comments.delete')} onPress={actions.onDelete} />
            ) : null}
          </>
        ) : (
          <>
            {actions.onHelpful ? (
              <ItemAction
                icon={ThumbsUp}
                active={comment.helpful}
                label={
                  comment.helpfulCount > 0
                    ? t('comments.helpfulCount', { count: comment.helpfulCount })
                    : t('comments.helpful')
                }
                accessibilityLabel={t('comments.helpfulLabel', { count: comment.helpfulCount })}
                onPress={actions.onHelpful}
              />
            ) : null}
            {actions.onReport ? (
              <ItemAction icon={Flag} label={t('comments.report')} onPress={actions.onReport} />
            ) : null}
            {actions.onHide ? (
              <ItemAction icon={EyeOff} label={t('comments.hide')} onPress={actions.onHide} />
            ) : null}
          </>
        )}
      </View>

      {actions.replies ? <ReplyThread comment={comment} actions={actions.replies} /> : null}
    </View>
  );
}

export function ReviewItemSkeleton() {
  const { spacing } = useTheme();
  return (
    <View
      style={[
        styles.row,
        { gap: spacing.md, paddingVertical: spacing.lg, alignItems: 'flex-start' },
      ]}
    >
      <Skeleton width={40} height={40} radius={20} />
      <View style={[styles.flex, { gap: spacing.sm }]}>
        <Skeleton width="35%" />
        <Skeleton />
        <Skeleton width="75%" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  flex: { flex: 1, minWidth: 0 },
});
