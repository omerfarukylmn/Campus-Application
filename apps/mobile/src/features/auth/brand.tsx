import { AppText, type AppTextProps } from '@/components/ui';
import { useTheme } from '@/theme';
import { useTranslation } from 'react-i18next';

/** "Kampüs Cepte." yazı logosu (noktası ana renkte) */
export function Brand(props: Omit<AppTextProps, 'children'>) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <AppText variant="heading" {...props}>
      {t('auth.brand')}
      <AppText variant="heading" style={{ color: colors.primary }}>
        .
      </AppText>
    </AppText>
  );
}
