import { CLASS_YEARS, type ClassYear } from '@kampus/shared';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Select } from '@/components/ui';
import { useTheme } from '@/theme';
import { useDepartments } from './api';

export interface StudentFieldsProps {
  departmentId: string | undefined;
  classYear: ClassYear | undefined;
  onDepartmentChange: (id: string) => void;
  onClassYearChange: (year: ClassYear) => void;
  departmentError?: string;
  classYearError?: string;
}

/** Bölüm + sınıf seçimi yan yana (kayıt ve profil düzenleme) */
export function StudentFields({
  departmentId,
  classYear,
  onDepartmentChange,
  onClassYearChange,
  departmentError,
  classYearError,
}: StudentFieldsProps) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const departments = useDepartments();
  const departmentOptions = (departments.data ?? []).map((d) => [d.id, d.name] as const);
  const yearOptions = CLASS_YEARS.map((year) => [year, t(`profile.classYear.${year}`)] as const);

  return (
    <View style={[styles.row, { gap: spacing.md }]}>
      <View style={styles.flex}>
        <Select
          label={t('profile.department')}
          options={departmentOptions}
          value={departmentId}
          onChange={onDepartmentChange}
          placeholder={departments.isPending ? t('profile.loadingDepartments') : undefined}
          disabled={departments.isPending}
          error={departments.isError ? departments.error.message : departmentError}
        />
      </View>
      <View style={styles.year}>
        <Select
          label={t('profile.classYearLabel')}
          options={yearOptions}
          value={classYear}
          onChange={onClassYearChange}
          error={classYearError}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  flex: { flex: 1, minWidth: 0 },
  year: { width: 132 },
});
