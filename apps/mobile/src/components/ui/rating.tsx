import { Star } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme';
import { CountUp } from './count-up';

export interface RatingProps {
  /** 0–5 arası puan */
  value: number;
  size?: number;
  /** Yanında "4,4" yazsın mı (sayarak yükselir) */
  showValue?: boolean;
}

/** Yıldız puanı: dolu yıldızlar warning rengi, boşlar outline */
export function Rating({ value, size = 16, showValue = true }: RatingProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const rounded = Math.round(value);
  return (
    <View
      accessible
      accessibilityLabel={t('common.ratingOf', {
        value: value.toLocaleString('tr-TR', { maximumFractionDigits: 1 }),
      })}
      style={styles.row}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          color={i <= rounded ? colors.warning : colors.outline}
          fill={i <= rounded ? colors.warning : 'transparent'}
        />
      ))}
      {showValue ? (
        <CountUp value={value} decimals={1} variant="caption" muted style={styles.valueText} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  valueText: { marginLeft: 4 },
});
