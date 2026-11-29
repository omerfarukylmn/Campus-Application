import { HttpStatus, Injectable } from '@nestjs/common';
import type { IsoDate, MealType } from '@kampus/shared';
import { AppException } from '../../common/index.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CommentsService } from '../comments/comments.service.js';
import type { MenuSettingsDto } from './dto/menu-admin.dto.js';
import type {
  DishDto,
  MenuDayDto,
  MenuDayStatus,
  MenuMealDto,
  MenuWeekDto,
  ServedOnDto,
} from './dto/menu.dto.js';
import {
  addDays,
  dbToYmd,
  istanbulYmd,
  isValidYmd,
  weekdayOf,
  weekStartOf,
  ymdToDb,
} from './menu-dates.js';
import { MenuErrorCode } from './menu.errors.js';
import { UNIEVI_URL } from './unievi-html.js';

/** Ayar satırı hiç girilmediyse kullanılan değerler */
export const DEFAULT_SETTINGS: MenuSettingsDto = {
  studentPriceKurus: 4500,
  staffPriceKurus: 9000,
  lunchHours: '11:30–14:00',
  dinnerHours: '16:30–19:00',
};

const MEAL_ORDER: MealType[] = ['LUNCH', 'DINNER'];
const WEEKEND_REASON = 'Hafta sonu yemek çıkmıyor';

export const mealInclude = {
  items: { include: { dish: true }, orderBy: { sortOrder: 'asc' } },
} satisfies Prisma.MealInclude;

type MealRecord = Prisma.MealGetPayload<{ include: typeof mealInclude }>;

export const invalidDate = () =>
  new AppException(MenuErrorCode.MENU_INVALID_DATE, 'Geçersiz tarih', HttpStatus.BAD_REQUEST);

export const dishNotFound = () =>
  new AppException(MenuErrorCode.MENU_DISH_NOT_FOUND, 'Yemek bulunamadı', HttpStatus.NOT_FOUND);

/**
 * Yemekhane menüsü (herkese açık). Sahibi: Üye 5
 * Bir gün: öğünlerinde yemek varsa açık; tatil girildiyse ya da hafta sonuysa kapalı; hafta içi
 * hiçbir şey girilmediyse "henüz açıklanmadı". Yemeklerin puanı comments modülünden (MEAL) gelir.
 */
@Injectable()
export class MenuService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly comments: CommentsService,
  ) {}

  async week(date?: IsoDate, now = new Date()): Promise<MenuWeekDto> {
    if (date && !isValidYmd(date)) throw invalidDate();
    const today = istanbulYmd(now);
    const weekStart = weekStartOf(date ?? today);
    const dates = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
    const range = { gte: ymdToDb(dates[0] ?? weekStart), lte: ymdToDb(dates[6] ?? weekStart) };

    const [meals, closures, settings] = await Promise.all([
      this.prisma.meal.findMany({ where: { date: range }, include: mealInclude }),
      this.prisma.menuClosure.findMany({ where: { date: range } }),
      this.settings(),
    ]);
    const dishIds = [...new Set(meals.flatMap((m) => m.items.map((i) => i.dishId)))];
    const ratings = await this.comments.summaries('MEAL', dishIds);

    const toMeal = (meal: MealRecord): MenuMealDto => ({
      type: meal.type,
      hours: meal.type === 'LUNCH' ? settings.lunchHours : settings.dinnerHours,
      totalCalories: meal.items.reduce((sum, item) => sum + (item.dish.calories ?? 0), 0),
      items: meal.items.map(({ dish }) => ({
        id: dish.id,
        name: dish.name,
        category: dish.category,
        calories: dish.calories,
        isVegetarian: dish.isVegetarian,
        average: ratings.get(dish.id)?.average ?? null,
        ratingCount: ratings.get(dish.id)?.ratingCount ?? 0,
      })),
    });

    const days = dates.map((ymd): MenuDayDto => {
      const closure = closures.find((c) => dbToYmd(c.date) === ymd);
      const dayMeals = meals
        .filter((m) => dbToYmd(m.date) === ymd && m.items.length > 0)
        .sort((a, b) => MEAL_ORDER.indexOf(a.type) - MEAL_ORDER.indexOf(b.type));
      const weekend = weekdayOf(ymd) >= 6;
      const status: MenuDayStatus = closure
        ? 'CLOSED'
        : dayMeals.length > 0
          ? 'OPEN'
          : weekend
            ? 'CLOSED'
            : 'NOT_PUBLISHED';
      // Üniversite Evi'nden okunan öğün varsa gün o kaynakla gösterilir
      const synced = dayMeals.filter((m) => m.source === 'UNIEVI');
      const syncedAt = synced
        .map((m) => m.syncedAt)
        .filter((at): at is Date => !!at)
        .sort((a, b) => b.getTime() - a.getTime())[0];
      return {
        date: ymd,
        weekday: weekdayOf(ymd),
        isToday: ymd === today,
        status,
        closedReason: closure?.reason ?? (status === 'CLOSED' ? WEEKEND_REASON : null),
        meals: status === 'OPEN' ? dayMeals.map(toMeal) : [],
        source: status !== 'OPEN' ? null : synced.length > 0 ? 'UNIEVI' : 'MANUAL',
        syncedAt: status === 'OPEN' ? (syncedAt?.toISOString() ?? null) : null,
      };
    });

    return {
      weekStart,
      studentPriceKurus: settings.studentPriceKurus,
      staffPriceKurus: settings.staffPriceKurus,
      days,
      sourceUrl: UNIEVI_URL,
    };
  }

  async dish(id: string, now = new Date()): Promise<DishDto> {
    const dish = await this.prisma.dish.findFirst({ where: { id, deletedAt: null } });
    if (!dish) throw dishNotFound();
    const today = ymdToDb(istanbulYmd(now));
    const servedOn = (where: Prisma.DateTimeFilter, order: 'asc' | 'desc') =>
      this.prisma.mealItem.findFirst({
        where: { dishId: id, meal: { date: where } },
        include: { meal: true },
        orderBy: [{ meal: { date: order } }, { meal: { type: order } }],
      });
    const [last, next] = await Promise.all([
      servedOn({ lte: today }, 'desc'),
      servedOn({ gt: today }, 'asc'),
    ]);
    const toServed = (item: typeof last): ServedOnDto | null =>
      item ? { date: dbToYmd(item.meal.date), type: item.meal.type } : null;
    return {
      id: dish.id,
      name: dish.name,
      category: dish.category,
      calories: dish.calories,
      isVegetarian: dish.isVegetarian,
      lastServed: toServed(last),
      nextServed: toServed(next),
    };
  }

  async settings(): Promise<MenuSettingsDto> {
    const row = await this.prisma.menuSettings.findUnique({ where: { id: 1 } });
    return row
      ? {
          studentPriceKurus: row.studentPriceKurus,
          staffPriceKurus: row.staffPriceKurus,
          lunchHours: row.lunchHours,
          dinnerHours: row.dinnerHours,
        }
      : DEFAULT_SETTINGS;
  }
}
