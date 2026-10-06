import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui';
import { useTheme } from '@/theme';
import type { MenuDay } from './api';
import { dayNumber, formatDayMonth } from './format';

/**
 * Haftanın 7 günü yan yana — Tasarım: design/make/src/kampus/Dining.tsx → Dining (gün şeridi)
 * Seçili gün primary (kapalıysa outline) zeminli; kapalı günlerde "Kapalı" yazar.
 */
export function DayStrip({
  days,
  selected,
  onSelect,
}: {
  days: MenuDay[];
  selected: string;
  onSelect: (date: string) => void;
}) {
  const { t } = useTranslation();
  const { colors, radius } = useTheme();
  const names = t('menu.weekdays', { returnObjects: true }) as string[];
  return (
    <View accessibilityRole="tablist" style={[styles.row, { gap: 4 }]}>
      {days.map((day) => {
        const on = day.date === selected;
        const closed = day.status !== 'OPEN';
        const bg = on
          ? closed
            ? colors.outline
            : colors.primary
          : closed
            ? colors.surfaceMuted
            : 'transparent';
        const fg =
          on && !closed ? colors.onPrimary : closed && !on ? colors.textMuted : colors.text;
        return (
          <Pressable
            key={day.date}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${formatDayMonth(day.date)}${closed ? `, ${t('menu.closed')}` : ''}`}
            onPress={() => onSelect(day.date)}
            style={[
              styles.day,
              {
                backgroundColor: bg,
                borderRadius: radius.md,
                borderWidth: day.isToday && !on ? 1 : 0,
                borderColor: colors.primary,
              },
            ]}
          >
            <AppText variant="caption" style={{ color: fg }}>
              {names[day.weekday]}
            </AppText>
            <AppText variant="label" style={{ color: fg }}>
              {dayNumber(day.date)}
            </AppText>
            {closed ? (
              <AppText variant="small" style={{ color: fg }} numberOfLines={1}>
                {t('menu.closed')}
              </AppText>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  day: { flex: 1, height: 68, alignItems: 'center', justifyContent: 'center' },
});
