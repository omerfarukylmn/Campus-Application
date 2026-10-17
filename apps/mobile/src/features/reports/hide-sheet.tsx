import { REPORT_RULES, type ReportTargetType } from '@kampus/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { AppText, Button, Chip, Sheet, TextField, useSnackbar } from '@/components/ui';
import { useTheme } from '@/theme';
import { useHideContent } from './api';

const PRESETS = ['INSULT', 'SPAM', 'PERSONAL_INFO', 'MISINFORMATION'] as const;

/**
 * Moderatör ve yönetici için "Yayından kaldır" alt sayfası — Sahibi: Üye 6
 * Hazır gerekçelerden biri seçilir ya da yazılır; içerik herkesten gizlenir, gerekçe yazara gider.
 * Yorum, cevap ve ilan için ortaktır. Kaldırılan içerik panelden (Moderasyon) geri alınır.
 */
export function HideSheet({
  visible,
  onClose,
  onHidden,
  targetType,
  targetId,
}: {
  visible: boolean;
  onClose: () => void;
  /** Kaldırınca (ör. listeyi tazelemek için) */
  onHidden?: () => void;
  targetType: ReportTargetType;
  targetId: string | null;
}) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const snackbar = useSnackbar();
  const hide = useHideContent();
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string>();
  const [prevVisible, setPrevVisible] = useState(visible);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      setReason('');
      setError(undefined);
    }
  }

  const submit = () => {
    const text = reason.trim();
    if (text.length < REPORT_RULES.REASON_MIN) {
      setError(t('reports.hide.error', { min: REPORT_RULES.REASON_MIN }));
      return;
    }
    if (!targetId) return;
    hide.mutate(
      { targetType, targetId, reason: text },
      {
        onSuccess: () => {
          onClose();
          onHidden?.();
          snackbar.show(t('reports.hide.done'));
        },
        onError: (e) => snackbar.show(e.message),
      },
    );
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('reports.hide.title')}
      footer={
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Button fullWidth variant="tonal" label={t('reports.cancel')} onPress={onClose} />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              fullWidth
              variant="danger"
              label={t('reports.hide.confirm')}
              loading={hide.isPending}
              onPress={submit}
            />
          </View>
        </View>
      }
    >
      <View style={{ gap: spacing.md }}>
        <AppText muted>{t('reports.hide.intro')}</AppText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
          {PRESETS.map((key) => (
            <Chip
              key={key}
              label={t(`reports.reasons.${key}`)}
              selected={reason === t(`reports.hide.presets.${key}`)}
              onPress={() => {
                setReason(t(`reports.hide.presets.${key}`));
                setError(undefined);
              }}
            />
          ))}
        </View>
        <TextField
          label={t('reports.hide.reason')}
          placeholder={t('reports.hide.placeholder')}
          value={reason}
          onChangeText={(text) => {
            setReason(text);
            setError(undefined);
          }}
          error={error}
          multiline
          maxLength={REPORT_RULES.REASON_MAX}
        />
      </View>
    </Sheet>
  );
}
