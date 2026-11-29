import { Role } from '@kampus/shared';
import { Check, X } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Banner, Button, useSnackbar } from '@/components/ui';
import { useAuth } from '@/core/auth/use-auth';
import { useTheme } from '@/theme';
import { type ApprovalKind, useReview } from './api';
import { ReasonSheet } from './reason-sheet';

/** API'deki ReasonDto / RejectDormRevisionDto sınırları */
export const REJECT_RULES: Record<ApprovalKind, { min: number; max: number }> = {
  events: { min: 10, max: 500 },
  campaigns: { min: 10, max: 500 },
  dorms: { min: 5, max: 300 },
};

/** Onayla + Reddet düğmeleri ve ret gerekçesi alt sayfası (etkinlik, kampanya, yurt güncellemesi) */
export function ReviewButtons({
  kind,
  id,
  onDone,
}: {
  kind: ApprovalKind;
  id: string;
  onDone?: () => void;
}) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const snackbar = useSnackbar();
  const review = useReview(kind);
  const [rejecting, setRejecting] = useState(false);

  const run = (reject?: string) =>
    review.mutate(
      { id, reject },
      {
        onSuccess: () => {
          setRejecting(false);
          snackbar.show(
            t(reject === undefined ? 'roles.approvals.approved' : 'roles.approvals.rejected'),
          );
          onDone?.();
        },
        onError: (error) => snackbar.show(error.message),
      },
    );

  return (
    <View style={{ flexDirection: 'row', gap: spacing.sm }}>
      <View style={{ flex: 1 }}>
        <Button
          fullWidth
          variant="outline"
          icon={X}
          label={t('roles.approvals.reject')}
          disabled={review.isPending}
          onPress={() => setRejecting(true)}
        />
      </View>
      <View style={{ flex: 1 }}>
        <Button
          fullWidth
          icon={Check}
          label={t('roles.approvals.approve')}
          loading={review.isPending && !rejecting}
          onPress={() => run()}
        />
      </View>
      <ReasonSheet
        visible={rejecting}
        onClose={() => setRejecting(false)}
        onSubmit={(reason) => run(reason)}
        title={t('roles.approvals.rejectTitle')}
        intro={t('roles.approvals.rejectIntro')}
        label={t('roles.approvals.reason')}
        placeholder={t('roles.approvals.reasonPlaceholder')}
        errorText="roles.approvals.reasonError"
        confirmLabel={t('roles.approvals.reject')}
        cancelLabel={t('roles.approvals.cancel')}
        min={REJECT_RULES[kind].min}
        max={REJECT_RULES[kind].max}
        loading={review.isPending}
      />
    </View>
  );
}

/**
 * Etkinlik ve kampanya detayında moderatöre ve yöneticiye görünen onay bölümü — Sahibi: Üye 2
 * Kayıt onay bekliyorsa (PENDING) açıklama ve Onayla / Reddet çıkar; diğer durumlarda hiçbir şey çizmez.
 */
export function ReviewPanel({
  kind,
  id,
  status,
}: {
  kind: 'events' | 'campaigns';
  id: string;
  status: string;
}) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const { hasRole } = useAuth();
  if (status !== 'PENDING' || !hasRole(Role.MODERATOR)) return null;
  return (
    <View style={{ gap: spacing.md }}>
      <Banner tone="warning" message={t('roles.approvals.pendingBanner')} />
      <ReviewButtons kind={kind} id={id} />
    </View>
  );
}
