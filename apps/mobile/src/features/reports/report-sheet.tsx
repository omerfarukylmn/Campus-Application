import {
  REPORT_REASONS,
  REPORT_RULES,
  type ReportReason,
  type ReportTargetType,
} from '@kampus/shared';
import { Check, Clock } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  AppText,
  Button,
  RadioMark,
  Sheet,
  StateIcon,
  TextField,
  useSnackbar,
} from '@/components/ui';
import { useTheme } from '@/theme';
import { useCreateReport } from './api';

type Step = 'form' | 'sent' | 'already';

/**
 * "Şikayet et" alt sayfası — Sahibi: Üye 6 · Tasarım: design/make/src/kampus/m3.tsx → ReportSheet
 * Neden (tek seçim) ve isteğe bağlı açıklama; "Diğer" seçilince açıklama zorunlu. Gönderince
 * teşekkür görünümü. Yorumlar ve ilanlar aynı sayfayı kullanır.
 */
export function ReportSheet({
  visible,
  onClose,
  targetType,
  targetId,
}: {
  visible: boolean;
  onClose: () => void;
  targetType: ReportTargetType;
  targetId: string | null;
}) {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const snackbar = useSnackbar();
  const report = useCreateReport();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<{ reason?: string; note?: string }>({});
  const [step, setStep] = useState<Step>('form');
  const [prevVisible, setPrevVisible] = useState(visible);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      setReason(null);
      setNote('');
      setErrors({});
      setStep('form');
    }
  }

  const send = () => {
    const next: typeof errors = {};
    if (!reason) next.reason = t('reports.errors.reason');
    if (reason === 'OTHER' && note.trim().length < REPORT_RULES.OTHER_NOTE_MIN) {
      next.note = t('reports.errors.note', { min: REPORT_RULES.OTHER_NOTE_MIN });
    }
    setErrors(next);
    if (!reason || next.note || !targetId) return;
    report.mutate(
      { targetType, targetId, reason, note: note.trim() || undefined },
      {
        onSuccess: (receipt) => setStep(receipt.alreadyReported ? 'already' : 'sent'),
        onError: (error) => snackbar.show(error.message),
      },
    );
  };

  if (step !== 'form') {
    const sent = step === 'sent';
    return (
      <Sheet
        visible={visible}
        onClose={onClose}
        title={t('reports.title')}
        footer={<Button fullWidth variant="tonal" label={t('reports.done')} onPress={onClose} />}
      >
        <View style={[styles.center, { paddingVertical: spacing.lg, gap: spacing.sm }]}>
          <StateIcon icon={sent ? Check : Clock} tone={sent ? 'success' : 'primary'} />
          <AppText variant="heading" style={[styles.text, { marginTop: spacing.sm }]}>
            {t(sent ? 'reports.sentTitle' : 'reports.alreadyTitle')}
          </AppText>
          <AppText muted style={styles.text}>
            {t(sent ? 'reports.sentText' : 'reports.alreadyText')}
          </AppText>
        </View>
      </Sheet>
    );
  }

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('reports.title')}
      footer={
        <View style={[styles.row, { gap: spacing.sm }]}>
          <View style={styles.flex}>
            <Button fullWidth variant="outline" label={t('reports.cancel')} onPress={onClose} />
          </View>
          <View style={styles.flex}>
            <Button
              fullWidth
              variant="danger"
              label={t('reports.send')}
              loading={report.isPending}
              onPress={send}
            />
          </View>
        </View>
      }
    >
      <AppText muted>{t(`reports.intro.${targetType}`)}</AppText>
      <View
        accessibilityRole="radiogroup"
        style={[
          styles.group,
          { borderColor: colors.border, borderRadius: radius.lg, marginTop: spacing.md },
        ]}
      >
        {REPORT_REASONS.map((value, i) => (
          <Pressable
            key={value}
            accessibilityRole="radio"
            accessibilityState={{ selected: reason === value }}
            onPress={() => {
              setReason(value);
              setErrors((e) => ({ ...e, reason: undefined }));
            }}
            style={({ pressed }) => [
              styles.row,
              styles.option,
              {
                gap: spacing.md,
                paddingHorizontal: spacing.lg,
                backgroundColor: pressed ? colors.surfaceMuted : 'transparent',
                borderBottomColor: colors.border,
                borderBottomWidth: i < REPORT_REASONS.length - 1 ? 1 : 0,
              },
            ]}
          >
            <RadioMark selected={reason === value} error={!!errors.reason} />
            <AppText>{t(`reports.reasons.${value}`)}</AppText>
          </Pressable>
        ))}
      </View>
      {errors.reason ? (
        <AppText variant="caption" style={{ color: colors.danger, marginTop: 6 }}>
          {errors.reason}
        </AppText>
      ) : null}
      <View style={{ marginTop: spacing.lg }}>
        <TextField
          label={t(reason === 'OTHER' ? 'reports.note' : 'reports.noteOptional')}
          placeholder={t('reports.notePlaceholder')}
          value={note}
          onChangeText={setNote}
          multiline
          maxLength={REPORT_RULES.NOTE_MAX}
          error={errors.note}
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center' },
  text: { textAlign: 'center' },
  group: { borderWidth: 1, overflow: 'hidden' },
  option: { minHeight: 52 },
});
