import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { AppText, Button, Sheet, TextField } from '@/components/ui';
import { useTheme } from '@/theme';

/**
 * Gerekçe isteyen alt sayfa (reddet, askıya al) — Sahibi: Üye 2
 * Gerekçe en az `min` karakter olmazsa hata gösterir; onaylayınca onSubmit(gerekçe) çağrılır.
 */
export function ReasonSheet({
  visible,
  onClose,
  onSubmit,
  title,
  intro,
  label,
  placeholder,
  errorText,
  confirmLabel,
  cancelLabel,
  min,
  max,
  loading,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
  title: string;
  intro: string;
  label: string;
  placeholder: string;
  /** min değeri {{min}} olarak verilir */
  errorText: string;
  confirmLabel: string;
  cancelLabel: string;
  min: number;
  max: number;
  loading?: boolean;
}) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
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
    if (text.length < min) {
      setError(t(errorText, { min }));
      return;
    }
    onSubmit(text);
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={title}
      footer={
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Button fullWidth variant="tonal" label={cancelLabel} onPress={onClose} />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              fullWidth
              variant="danger"
              label={confirmLabel}
              loading={loading}
              onPress={submit}
            />
          </View>
        </View>
      }
    >
      <View style={{ gap: spacing.md }}>
        <AppText muted>{intro}</AppText>
        <TextField
          label={label}
          placeholder={placeholder}
          value={reason}
          onChangeText={(text) => {
            setReason(text);
            setError(undefined);
          }}
          error={error}
          multiline
          maxLength={max}
        />
      </View>
    </Sheet>
  );
}
