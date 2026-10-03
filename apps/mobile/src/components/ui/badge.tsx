import type { ApprovalStatus } from '@kampus/shared';
import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { type ColorTokens, useTheme } from '@/theme';
import { AppText } from './app-text';

export type Tone = 'primary' | 'tertiary' | 'success' | 'warning' | 'danger' | 'neutral';

/** Tonun zemin ve yazı rengi; rozet dışında ikon daireleri için de kullanılır */
export function toneColors(colors: ColorTokens, tone: Tone) {
  switch (tone) {
    case 'primary':
      return { bg: colors.primaryContainer, fg: colors.onPrimaryContainer };
    case 'tertiary':
      return { bg: colors.tertiaryContainer, fg: colors.onTertiaryContainer };
    case 'success':
      return { bg: colors.successContainer, fg: colors.onSuccessContainer };
    case 'warning':
      return { bg: colors.warningContainer, fg: colors.onWarningContainer };
    case 'danger':
      return { bg: colors.dangerContainer, fg: colors.onDangerContainer };
    case 'neutral':
      return { bg: colors.surfaceMuted, fg: colors.textMuted };
  }
}

export interface BadgeProps {
  label: string;
  /** kategori: primary · kampanya/indirim: tertiary · durum: success/warning/danger */
  tone?: Tone;
  icon?: LucideIcon;
}

/** Rozet: 24 px, hap şeklinde, small yazı stili */
export function Badge({ label, tone = 'primary', icon: Icon }: BadgeProps) {
  const { colors } = useTheme();
  const c = toneColors(colors, tone);
  return (
    <View style={[styles.root, { backgroundColor: c.bg }]}>
      {Icon ? <Icon size={14} strokeWidth={2.6} color={c.fg} /> : null}
      <AppText variant="small" numberOfLines={1} style={{ color: c.fg }}>
        {label}
      </AppText>
    </View>
  );
}

const STATUS_TONE: Record<ApprovalStatus, Tone> = {
  DRAFT: 'neutral',
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
};

/** Onay durumu rozeti: Taslak · Onay bekliyor · Onaylandı · Reddedildi */
export function StatusBadge({ status }: { status: ApprovalStatus }) {
  const { t } = useTranslation();
  return <Badge tone={STATUS_TONE[status]} label={t(`common.approval.${status}`)} />;
}

const styles = StyleSheet.create({
  root: {
    height: 24,
    paddingHorizontal: 10,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
  },
});
