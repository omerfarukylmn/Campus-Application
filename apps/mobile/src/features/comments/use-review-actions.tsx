import { Role, type ReportTargetType } from '@kampus/shared';
import { useRouter } from 'expo-router';
import { Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Dialog, useSnackbar } from '@/components/ui';
import { queryClient } from '@/core/api/query-client';
import { useAuth } from '@/core/auth/use-auth';
import { HideSheet } from '@/features/reports/hide-sheet';
import { ReportSheet } from '@/features/reports/report-sheet';
import {
  type Comment,
  type CommentReply,
  type CommentTargetRef,
  commentsKeys,
  useDeleteComment,
  useDeleteReply,
  useHelpful,
} from './api';
import { ReplySheet } from './reply-sheet';
import type { ReviewItemActions } from './review-item';
import { WriteReviewSheet } from './write-review-sheet';

/**
 * Bir kaydın yorumlarındaki ortak eylemler: yaz/düzenle sayfası, faydalı, şikayet, silme onayı,
 * cevap yazma, yazarın profiline gitme; moderatör ve yöneticide yorumu/cevabı yayından kaldırma.
 * Misafir yazmaya, oy vermeye, cevaplamaya, profile veya şikayete basarsa giriş ekranına gider.
 *   const reviews = useReviewActions(target);
 *   <ReviewItem comment={c} {...reviews.actionsFor(c)} />  ...  {reviews.elements}
 */
export function useReviewActions(target: CommentTargetRef) {
  const { t } = useTranslation();
  const router = useRouter();
  const snackbar = useSnackbar();
  const { isSignedIn, hasRole, user } = useAuth();
  const reviewer = hasRole(Role.MODERATOR, Role.ADMIN);
  const helpful = useHelpful(target);
  const remove = useDeleteComment(target);
  const removeReply = useDeleteReply(target);
  const [replying, setReplying] = useState<{
    visible: boolean;
    comment: Comment | null;
    existing: CommentReply | null;
  }>({ visible: false, comment: null, existing: null });
  const [deletingReply, setDeletingReply] = useState<CommentReply | null>(null);
  const [hiding, setHiding] = useState<{
    visible: boolean;
    type: ReportTargetType;
    id: string | null;
  }>({ visible: false, type: 'COMMENT', id: null });
  const [writing, setWriting] = useState<{
    visible: boolean;
    existing: Comment | null;
    rating?: number;
  }>({ visible: false, existing: null });
  const [reporting, setReporting] = useState<{
    visible: boolean;
    type: ReportTargetType;
    id: string | null;
  }>({ visible: false, type: 'COMMENT', id: null });
  const [deleting, setDeleting] = useState<string | null>(null);

  const signedIn = (run: () => void) => () => {
    if (isSignedIn) run();
    else router.push('/login');
  };

  /** existing verilirse düzenleme; rating yeni yorumda önceden seçili yıldız */
  const openWrite = (existing?: Comment | null, rating?: number) =>
    signedIn(() => setWriting({ visible: true, existing: existing ?? null, rating }))();

  /** Profil sayfası; kendi adına dokununca Profil sekmesi */
  const openProfile = (userId: string) =>
    signedIn(() =>
      userId === user?.id
        ? router.push('/profile')
        : router.push({ pathname: '/users/[id]', params: { id: userId } }),
    );

  const actionsFor = (comment: Comment): ReviewItemActions => ({
    onHelpful: signedIn(() =>
      helpful.mutate(
        { comment, helpful: !comment.helpful },
        { onError: (error) => snackbar.show(error.message) },
      ),
    ),
    onReport: signedIn(() => setReporting({ visible: true, type: 'COMMENT', id: comment.id })),
    onEdit: () => setWriting({ visible: true, existing: comment }),
    onDelete: () => setDeleting(comment.id),
    onReply: signedIn(() => setReplying({ visible: true, comment, existing: null })),
    onAuthorPress: openProfile(comment.author.id),
    onHide:
      reviewer && !comment.mine
        ? () => setHiding({ visible: true, type: 'COMMENT', id: comment.id })
        : undefined,
    replies: {
      onAuthorPress: (userId) => openProfile(userId)(),
      onEdit: (reply) => setReplying({ visible: true, comment, existing: reply }),
      onDelete: (reply) => setDeletingReply(reply),
      onReport: (reply) =>
        signedIn(() => setReporting({ visible: true, type: 'REPLY', id: reply.id }))(),
      onHide: reviewer
        ? (reply) => setHiding({ visible: true, type: 'REPLY', id: reply.id })
        : undefined,
    },
  });

  const elements = (
    <>
      <WriteReviewSheet
        visible={writing.visible}
        existing={writing.existing}
        initialRating={writing.rating}
        target={target}
        onClose={() => setWriting((w) => ({ ...w, visible: false }))}
      />
      <ReportSheet
        visible={reporting.visible}
        targetType={reporting.type}
        targetId={reporting.id}
        onClose={() => setReporting((r) => ({ ...r, visible: false }))}
      />
      <ReplySheet
        visible={replying.visible}
        target={target}
        comment={replying.comment}
        existing={replying.existing}
        onClose={() => setReplying((r) => ({ ...r, visible: false }))}
      />
      <HideSheet
        visible={hiding.visible}
        targetType={hiding.type}
        targetId={hiding.id}
        onClose={() => setHiding((h) => ({ ...h, visible: false }))}
        onHidden={() =>
          void queryClient.invalidateQueries({ queryKey: commentsKeys.target(target) })
        }
      />
      <Dialog
        visible={deletingReply !== null}
        onClose={() => setDeletingReply(null)}
        icon={Trash2}
        tone="danger"
        title={t('comments.reply.deleteTitle')}
        description={t('comments.reply.deleteText')}
        actions={
          <>
            <Button
              fullWidth
              variant="tonal"
              label={t('comments.keep')}
              onPress={() => setDeletingReply(null)}
            />
            <Button
              fullWidth
              variant="danger"
              label={t('comments.deleteConfirm')}
              loading={removeReply.isPending}
              onPress={() =>
                deletingReply &&
                removeReply.mutate(
                  { replyId: deletingReply.id, commentId: deletingReply.commentId },
                  {
                    onSuccess: () => {
                      setDeletingReply(null);
                      snackbar.show(t('comments.reply.deleted'));
                    },
                    onError: (error) => snackbar.show(error.message),
                  },
                )
              }
            />
          </>
        }
      />
      <Dialog
        visible={deleting !== null}
        onClose={() => setDeleting(null)}
        icon={Trash2}
        tone="danger"
        title={t('comments.deleteTitle')}
        description={t('comments.deleteText')}
        actions={
          <>
            <Button
              fullWidth
              variant="tonal"
              label={t('comments.keep')}
              onPress={() => setDeleting(null)}
            />
            <Button
              fullWidth
              variant="danger"
              label={t('comments.deleteConfirm')}
              loading={remove.isPending}
              onPress={() =>
                deleting &&
                remove.mutate(deleting, {
                  onSuccess: () => {
                    setDeleting(null);
                    snackbar.show(t('comments.toast.deleted'));
                  },
                  onError: (error) => snackbar.show(error.message),
                })
              }
            />
          </>
        }
      />
    </>
  );

  return { openWrite, actionsFor, elements };
}
