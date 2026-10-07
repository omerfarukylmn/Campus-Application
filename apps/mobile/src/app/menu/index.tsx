import { formatPriceKurus, type IsoDate } from '@kampus/shared';
import { useRouter } from 'expo-router';
import { CalendarX2, ChevronLeft, ChevronRight, Info, UtensilsCrossed } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Appear,
  EmptyState,
  ErrorState,
  IconButton,
  Segmented,
  Skeleton,
  TopBar,
} from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import { type MenuDay, useMenuWeek } from '@/features/menu/api';
import { DayStrip } from '@/features/menu/day-strip';
import { formatWeekRange, shiftDays } from '@/features/menu/format';
import { MealCard, MealCardSkeleton } from '@/features/menu/meal-card';
import { useStaffPrice } from '@/features/menu/use-staff-price';
import { WeekList } from '@/features/menu/week-list';
import { useTheme } from '@/theme';

type View_ = 'day' | 'week';

/**
 * Yemekhane — Sahibi: Üye 5 · Tasarım: design/make/src/kampus/Dining.tsx → Dining
 * Günlük (gün şeridi + öğle/akşam kartları) ve haftalık görünüm; önceki/sonraki hafta.
 */
export default function MenuScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing, radius } = useTheme();
  const [view, setView] = useState<View_>('day');
  /** Gösterilen haftanın herhangi bir günü; boşsa bu hafta */
  const [weekOf, setWeekOf] = useState<IsoDate | undefined>(undefined);
  const [selected, setSelected] = useState<IsoDate | undefined>(undefined);
  const query = useMenuWeek(weekOf);
  const refresh = usePullToRefresh(query.refetch);
  const week = query.data;
  const day: MenuDay | undefined = week
    ? (week.days.find((d) => d.date === selected) ??
      week.days.find((d) => d.isToday) ??
      week.days[0])
    : undefined;
  const staff = useStaffPrice();
  const price = week ? formatPriceKurus(staff ? week.staffPriceKurus : week.studentPriceKurus) : '';

  const moveWeek = (days: number) => {
    if (!week) return;
    const next = shiftDays(week.weekStart, days);
    setWeekOf(next);
    setSelected(next);
  };

  const renderDay = () => {
    if (!week || !day) return null;
    if (day.status !== 'OPEN') {
      const weekend = day.weekday >= 6;
      return (
        <EmptyState
          icon={day.status === 'CLOSED' ? CalendarX2 : UtensilsCrossed}
          title={
            day.status === 'CLOSED'
              ? t(day.isToday ? 'menu.closedTodayTitle' : 'menu.closedTitle')
              : t('menu.notPublishedTitle')
          }
          description={
            day.status === 'CLOSED' ? (day.closedReason ?? '') : t('menu.notPublishedText')
          }
          actionLabel={weekend ? t('menu.goMonday') : undefined}
          onAction={weekend ? () => moveWeek(7) : undefined}
        />
      );
    }
    return (
      <View key={day.date} style={{ gap: spacing.md }}>
        <Appear index={0}>
          <View
            style={[
              styles.row,
              {
                gap: spacing.sm,
                backgroundColor: colors.primaryContainer,
                borderRadius: radius.md,
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.md,
              },
            ]}
          >
            <Info size={16} color={colors.primary} />
            <AppText variant="caption" style={[styles.flex, { color: colors.onPrimaryContainer }]}>
              {t(staff ? 'menu.pricesStaff' : 'menu.prices', {
                student: formatPriceKurus(week.studentPriceKurus),
                staff: formatPriceKurus(week.staffPriceKurus),
              })}
            </AppText>
          </View>
        </Appear>
        {day.meals.map((meal, i) => (
          <Appear key={meal.type} index={i + 1}>
            <MealCard
              meal={meal}
              price={price}
              onDish={(dish) =>
                router.push({ pathname: '/menu/dishes/[id]', params: { id: dish.id } })
              }
            />
          </Appear>
        ))}
      </View>
    );
  };

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar title={t('menu.title')} />
      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          paddingTop: spacing.sm,
          paddingBottom: insets.bottom + spacing.xl,
          gap: spacing.md,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl {...refresh} tintColor={colors.primary} colors={[colors.primary]} />
        }
      >
        <Segmented<View_>
          items={[
            ['day', t('menu.daily')],
            ['week', t('menu.weekly')],
          ]}
          value={view}
          onChange={setView}
        />
        <View style={[styles.row, styles.between]}>
          <IconButton icon={ChevronLeft} label={t('menu.prevWeek')} onPress={() => moveWeek(-7)} />
          <AppText variant="label">
            {week
              ? week.days.some((d) => d.isToday)
                ? t('menu.thisWeek')
                : formatWeekRange(week.weekStart, week.days[6]?.date ?? week.weekStart)
              : ' '}
          </AppText>
          <IconButton icon={ChevronRight} label={t('menu.nextWeek')} onPress={() => moveWeek(7)} />
        </View>

        {query.isPending ? (
          <View style={{ gap: spacing.md }} accessibilityLabel={t('common.loading')}>
            <Skeleton height={68} radius={radius.md} />
            <MealCardSkeleton />
            <MealCardSkeleton />
          </View>
        ) : query.isError ? (
          <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
        ) : view === 'day' && week && day ? (
          <>
            <DayStrip days={week.days} selected={day.date} onSelect={setSelected} />
            {renderDay()}
          </>
        ) : week ? (
          <WeekList
            days={week.days}
            onSelect={(date) => {
              setSelected(date);
              setView('day');
            }}
          />
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { justifyContent: 'space-between' },
});
