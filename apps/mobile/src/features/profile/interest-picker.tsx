import { INTERESTS, type Interest, MAX_INTERESTS } from '@kampus/shared';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Chip, useSnackbar } from '@/components/ui';
import { useTheme } from '@/theme';

export interface InterestPickerProps {
  value: Interest[];
  onChange: (value: Interest[]) => void;
}

/** İlgi alanı seçimi: en fazla 5; 6.'ya basınca kısa uyarı çıkar */
export function InterestPicker({ value, onChange }: InterestPickerProps) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const snackbar = useSnackbar();

  const toggle = (interest: Interest) => {
    if (value.includes(interest)) {
      onChange(value.filter((i) => i !== interest));
    } else if (value.length >= MAX_INTERESTS) {
      snackbar.show(t('profile.interestsMax', { max: MAX_INTERESTS }));
    } else {
      onChange([...value, interest]);
    }
  };

  return (
    <View style={{ gap: spacing.md }}>
      <View style={styles.header}>
        <AppText variant="label">{t('profile.interestsLabel')}</AppText>
        <AppText variant="caption" muted>
          {t('profile.interestsCount', { count: value.length, max: MAX_INTERESTS })}
        </AppText>
      </View>
      <View style={[styles.wrap, { gap: spacing.sm }]}>
        {INTERESTS.map((interest) => (
          <Chip
            key={interest}
            label={t(`profile.interests.${interest}`)}
            selected={value.includes(interest)}
            onPress={() => toggle(interest)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
});
