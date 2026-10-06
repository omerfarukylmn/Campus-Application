import { useRouter } from 'expo-router';
import { Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Dialog, useSnackbar } from '@/components/ui';
import { useAuth } from '@/core/auth/use-auth';
import { ReportSheet } from '@/features/reports/report-sheet';
import { type Comment, type CommentTargetRef, useDeleteComment, useHelpful } from './api';
import type { ReviewItemActions } from './review-item';
import { WriteReviewSheet } from './write-review-sheet';

/**
 * Bir kaydın yorumlarındaki ortak eylemler: yaz/düzenle sayfası, faydalı, şikayet ve silme onayı.
 * Misafir yazmaya, oy vermeye veya şikayete basarsa giriş ekranına gider.
 *   const reviews = useReviewActions(target);
 *   <ReviewItem comment={c} {...reviews.actionsFor(c)} />  ...  {reviews.elements}
 */
export function useReviewActions(target: CommentTargetRef) {
  const { t } = useTranslation();
  const router = useRouter();
  const snackbar = useSnackbar();
  const { isSignedIn } = useAuth();
  const helpful = useHelpful(target);
  const remove = useDeleteComment(target);
  const [writing, setWriting] = useState<{
    visible: boolean;
    existing: Comment | null;
    rating?: number;
  }>({ visible: false, existing: null });
  const [reporting, setReporting] = useState<{ visible: boolean; id: string | null }>({
    visible: false,
    id: null,
  });
  const [deleting, setDeleting] = useState<string | null>(null);

  const signedIn = (run: () => void) => () => {
    if (isSignedIn) run();
    else router.push('/login');
  };

  /** existing verilirse düzenleme; rating yeni yorumda önceden seçili yıldız */
  const openWrite = (existing?: Comment | null, rating?: number) =>
    signedIn(() => setWriting({ visible: true, existing: existing ?? null, rating }))();

  const actionsFor = (comment: Comment): ReviewItemActions => ({
    onHelpful: signedIn(() =>
      helpful.mutate(
        { comment, helpful: !comment.helpful },
        { onError: (error) => snackbar.show(error.message) },
      ),
    ),
    onReport: signedIn(() => setReporting({ visible: true, id: comment.id })),
    onEdit: () => setWriting({ visible: true, existing: comment }),
    onDelete: () => setDeleting(comment.id),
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
        targetType="COMMENT"
        targetId={reporting.id}
        onClose={() => setReporting((r) => ({ ...r, visible: false }))}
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
