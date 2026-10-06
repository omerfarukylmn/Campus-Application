import { ChevronRight } from 'lucide-react-native';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, Card } from '@/components/ui';
import { useTheme } from '@/theme';
import type { MenuDay, MenuMeal } from './api';
import { dayNumber } from './format';

const mainOf = (meal: MenuMeal | undefined) =>
  (meal?.items.find((d) => d.category === 'MAIN') ?? meal?.items[0])?.name;

/**
 * Haftalık görünüm: her gün öğle ve akşamın ana yemeği — Tasarım: Dining.tsx → week
 * Güne dokununca günlük görünüm o günle açılır.
 */
export function WeekList({
  days,
  onSelect,
}: {
  days: MenuDay[];
  onSelect: (date: string) => void;
}) {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  const names = t('menu.weekdays', { returnObjects: true }) as string[];
  return (
    <Card padded={false}>
      {days.map((day, i) => {
        const lunch = mainOf(day.meals.find((m) => m.type === 'LUNCH'));
        const dinner = mainOf(day.meals.find((m) => m.type === 'DINNER'));
        return (
          <Fragment key={day.date}>
            {i > 0 ? <View style={[styles.divider, { backgroundColor: colors.border }]} /> : null}
            <Pressable
              accessibilityRole="button"
              onPress={() => onSelect(day.date)}
              style={({ pressed }) => [
                styles.row,
                {
                  paddingHorizontal: spacing.lg,
                  paddingVertical: spacing.md,
                  gap: spacing.md,
                  backgroundColor: pressed ? colors.surfaceMuted : 'transparent',
                },
              ]}
            >
              <AppText
                variant="label"
                style={[styles.date, day.isToday ? { color: colors.primary } : null]}
              >
                {`${names[day.weekday]} ${dayNumber(day.date)}`}
              </AppText>
              <View style={styles.flex}>
                {day.status === 'OPEN' ? (
                  <>
                    <MealLine label={t('menu.mealShort.LUNCH')} dish={lunch} />
                    <MealLine label={t('menu.mealShort.DINNER')} dish={dinner} />
                  </>
                ) : (
                  <AppText muted numberOfLines={1}>
                    {day.status === 'CLOSED'
                      ? (day.closedReason ?? t('menu.closed'))
                      : t('menu.notPublishedTitle')}
                  </AppText>
                )}
              </View>
              <ChevronRight size={18} color={colors.textMuted} />
            </Pressable>
          </Fragment>
        );
      })}
    </Card>
  );
}

function MealLine({ label, dish }: { label: string; dish?: string }) {
  return (
    <AppText numberOfLines={1}>
      <AppText variant="caption" muted>{`${label}  `}</AppText>
      {dish ?? '—'}
    </AppText>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, minWidth: 0 },
  date: { width: 56 },
  divider: { height: 1 },
});
