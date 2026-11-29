import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Badge } from '@/components/ui';
import { useTheme } from '@/theme';
import type { DormGender, DormType } from './api';

/** Tür rozeti: KYK primary dolgulu, özel koyu (tasarım: Dorms.tsx → DormCard) */
export function DormTypeBadge({ type }: { type: DormType }) {
  const { t } = useTranslation();
  const { colors, radius, spacing } = useTheme();
  const kyk = type === 'KYK';
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: kyk ? colors.primary : colors.inverseSurface,
          borderRadius: radius.sm,
          paddingHorizontal: spacing.sm,
        },
      ]}
    >
      <AppText variant="small" style={{ color: kyk ? colors.onPrimary : colors.inverseText }}>
        {t(`dorms.types.${type}`)}
      </AppText>
    </View>
  );
}

export function DormBadges({ type, gender }: { type: DormType; gender: DormGender }) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  return (
    <View style={[styles.row, { gap: spacing.xs }]}>
      <DormTypeBadge type={type} />
      <Badge label={t(`dorms.genders.${gender}`)} tone="neutral" />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  badge: { height: 24, justifyContent: 'center' },
});
