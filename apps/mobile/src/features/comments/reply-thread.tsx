import { formatRelativeTr } from '@kampus/shared';
import { BadgeCheck, EyeOff, Flag, Pencil, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, Avatar, Badge } from '@/components/ui';
import { useTheme } from '@/theme';
import { type Comment, type CommentReply, useAllReplies } from './api';
import { ItemAction } from './item-action';

/** Varsayılan olarak gösterilen cevap sayısı; fazlası "n cevabı daha gör" ile açılır */
const COLLAPSED = 2;

export interface ReplyActions {
  onAuthorPress: (userId: string) => void;
  onEdit: (reply: CommentReply) => void;
  onDelete: (reply: CommentReply) => void;
  onReport: (reply: CommentReply) => void;
  /** Yalnızca moderatör ve yöneticide */
  onHide?: (reply: CommentReply) => void;
}

/**
 * Yorumun altındaki cevaplar — Sahibi: Üye 6
 * Soldan girintili, ince çizgiyle yoruma bağlı. Kaydın sahibi (etkinliği düzenleyen, işletme
 * sahibi) cevap yazınca adının yanında "Yetkili" rozeti görünür.
 */
export function ReplyThread({ comment, actions }: { comment: Comment; actions: ReplyActions }) {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  const [expanded, setExpanded] = useState(false);
  // Gelen ilk cevaplardan fazlası varsa açılınca hepsi istenir
  const needsAll = expanded && comment.replyCount > comment.replies.length;
  const all = useAllReplies(comment.id, needsAll);
  if (comment.replyCount === 0) return null;

  const source = needsAll && all.data ? all.data : comment.replies;
  const shown = expanded ? source : source.slice(0, COLLAPSED);
  const hiddenCount = comment.replyCount - shown.length;

  return (
    <View
      style={[
        styles.thread,
        { borderLeftColor: colors.border, paddingLeft: spacing.md, marginLeft: spacing.lg },
      ]}
    >
      {shown.map((reply) => (
        <ReplyRow key={reply.id} reply={reply} actions={actions} />
      ))}
      {hiddenCount > 0 ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setExpanded(true)}
          hitSlop={8}
          style={styles.more}
        >
          <AppText variant="small" style={{ color: colors.primary }}>
            {all.isFetching
              ? t('common.loading')
              : t('comments.reply.more', { count: hiddenCount })}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

function ReplyRow({ reply, actions }: { reply: CommentReply; actions: ReplyActions }) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.xs, paddingVertical: spacing.sm }}>
      <View style={[styles.row, { gap: spacing.sm }]}>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={t('comments.openProfile', { name: reply.author.fullName })}
          onPress={() => actions.onAuthorPress(reply.author.id)}
          style={[styles.row, styles.flex, { gap: spacing.sm }]}
        >
          <Avatar name={reply.author.fullName} uri={reply.author.avatarUrl} size={28} />
          <AppText variant="label" numberOfLines={1} style={styles.shrink}>
            {reply.mine ? `${reply.author.fullName} · ${t('comments.you')}` : reply.author.fullName}
          </AppText>
          {reply.official ? (
            <Badge label={t('comments.reply.official')} tone="tertiary" icon={BadgeCheck} />
          ) : null}
        </Pressable>
        <AppText variant="caption" muted>
          {formatRelativeTr(reply.createdAt)}
          {reply.edited ? ` · ${t('comments.edited')}` : ''}
        </AppText>
      </View>
      <AppText selectable>{reply.body}</AppText>
      <View style={[styles.row, { marginLeft: -spacing.md }]}>
        {reply.mine ? (
          <>
            <ItemAction
              icon={Pencil}
              label={t('comments.edit')}
              onPress={() => actions.onEdit(reply)}
            />
            <ItemAction
              icon={Trash2}
              label={t('comments.delete')}
              onPress={() => actions.onDelete(reply)}
            />
          </>
        ) : (
          <ItemAction
            icon={Flag}
            label={t('comments.report')}
            onPress={() => actions.onReport(reply)}
          />
        )}
        {actions.onHide && !reply.mine ? (
          <ItemAction
            icon={EyeOff}
            label={t('comments.hide')}
            onPress={() => actions.onHide?.(reply)}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  thread: { borderLeftWidth: 2 },
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, minWidth: 0 },
  shrink: { flexShrink: 1 },
  more: { paddingVertical: 8 },
});
