import { COMMENT_RULES } from '@kampus/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { AppText, Button, Sheet, TextField, useSnackbar } from '@/components/ui';
import { ModerationNotice } from '@/features/moderation/moderation-notice';
import { contentRejection } from '@/features/moderation/rejection';
import { useTheme } from '@/theme';
import { type Comment, type CommentReply, type CommentTargetRef, useSaveReply } from './api';

/**
 * Yoruma cevap yaz / cevabı düzenle — Sahibi: Üye 6
 * Üstte cevaplanan yorumun kısa hali; metin 2–500 karakter. Gönderince yorumun sahibine bildirim
 * gider.
 */
export function ReplySheet({
  visible,
  onClose,
  target,
  comment,
  existing,
}: {
  visible: boolean;
  onClose: () => void;
  target: CommentTargetRef;
  comment: Comment | null;
  /** Verilirse düzenleme */
  existing: CommentReply | null;
}) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const snackbar = useSnackbar();
  const save = useSaveReply(target);
  const [body, setBody] = useState('');
  const [error, setError] = useState<string>();
  /** Küfür/hakaret denetiminin uyarısı (sunucudan) */
  const [notice, setNotice] = useState<string>();
  const [prevVisible, setPrevVisible] = useState(visible);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      setBody(existing?.body ?? '');
      setError(undefined);
      setNotice(undefined);
    }
  }

  const send = () => {
    const text = body.trim();
    if (text.length < COMMENT_RULES.REPLY_MIN) {
      setError(t('comments.reply.tooShort'));
      return;
    }
    if (!comment) return;
    save.mutate(
      { commentId: comment.id, replyId: existing?.id, body: text },
      {
        onSuccess: () => {
          onClose();
          snackbar.show(existing ? t('comments.reply.updated') : t('comments.reply.sent'));
        },
        onError: (e) => {
          const rejection = contentRejection(e);
          if (rejection) setNotice(rejection.message);
          else setError(e.message);
        },
      },
    );
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={existing ? t('comments.reply.editTitle') : t('comments.reply.title')}
      footer={
        <View style={{ gap: spacing.md }}>
          {notice ? <ModerationNotice message={notice} /> : null}
          <Button
            fullWidth
            label={existing ? t('comments.reply.save') : t('comments.reply.send')}
            loading={save.isPending}
            onPress={send}
          />
        </View>
      }
    >
      <View style={{ gap: spacing.md }}>
        {comment ? (
          <AppText variant="caption" muted numberOfLines={2}>
            {comment.body
              ? `${comment.author.fullName}: ${comment.body}`
              : t('comments.reply.toRating', { name: comment.author.fullName })}
          </AppText>
        ) : null}
        <TextField
          label={t('comments.reply.label')}
          placeholder={t('comments.reply.placeholder')}
          value={body}
          onChangeText={(text) => {
            setBody(text);
            setError(undefined);
            setNotice(undefined);
          }}
          error={error}
          multiline
          maxLength={COMMENT_RULES.REPLY_MAX}
        />
      </View>
    </Sheet>
  );
}
