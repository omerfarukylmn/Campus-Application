import { HttpStatus, Injectable } from '@nestjs/common';
import {
  DISH_CATEGORIES,
  type DishCategory,
  foldSearchText,
  type IsoDate,
  type MealType,
} from '@kampus/shared';
import { AppException, AuditService, Paginated } from '../../common/index.js';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CommentsService } from '../comments/comments.service.js';
import type {
  CreateDishDto,
  DishAdminDto,
  ImportResultDto,
  ListDishesQueryDto,
  MenuSettingsDto,
  SaveMenuDayDto,
  UpdateDishDto,
  UpdateMenuSettingsDto,
} from './dto/menu-admin.dto.js';
import type { MenuDayDto, MenuWeekDto } from './dto/menu.dto.js';
import { addDays, istanbulYmd, isValidYmd, weekStartOf, ymdToDb } from './menu-dates.js';
import { MenuErrorCode } from './menu.errors.js';
import { dishNotFound, invalidDate, MenuService } from './menu.service.js';

/** CSV'de öğün adları */
/** Öğünün kaynağı: elle (panel, CSV, kopyalama) ya da Üniversite Evi sitesi */
type MealOrigin = { source: 'MANUAL' | 'UNIEVI'; syncedAt: Date | null };
const MANUAL: MealOrigin = { source: 'MANUAL', syncedAt: null };

const MEAL_WORDS: Record<string, MealType> = {
  ogle: 'LUNCH',
  'ogle yemegi': 'LUNCH',
  lunch: 'LUNCH',
  aksam: 'DINNER',
  'aksam yemegi': 'DINNER',
  dinner: 'DINNER',
};

/** Katalogda olmayan yemeğin türü adından tahmin edilir; panelden düzeltilebilir */
const CATEGORY_HINTS: [RegExp, DishCategory][] = [
  [/corba/, 'SOUP'],
  [/salata|cacik|piyaz|tursu|yogurt/, 'SALAD'],
  [/ayran|limonata|salgam|komposto|meyve suyu|soda|cay/, 'DRINK'],
  [/tatli|sutlac|baklava|puding|kadayif|revani|helva|kek|meyve|irmik|kazandibi|lokma/, 'DESSERT'],
  [/pilav|makarna|eriste|borek|patates|bulgur|kuskus|manti/, 'SIDE'],
];

export function guessCategory(name: string): DishCategory {
  const folded = foldSearchText(name);
  return CATEGORY_HINTS.find(([pattern]) => pattern.test(folded))?.[1] ?? 'MAIN';
}

/** "23.11.2026" veya "2026-11-23" → "2026-11-23" */
function parseDate(cell: string): IsoDate | null {
  const dotted = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(cell);
  const ymd = dotted
    ? `${dotted[3]}-${dotted[2]?.padStart(2, '0')}-${dotted[1]?.padStart(2, '0')}`
    : cell;
  return isValidYmd(ymd) ? ymd : null;
}

/**
 * Panel: yemek kataloğu, günlük menü düzenleme, haftayı kopyalama, CSV içe aktarma ve ayarlar.
 * Yalnızca admin (SKS). Sahibi: Üye 5
 */
@Injectable()
export class MenuAdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly menu: MenuService,
    private readonly comments: CommentsService,
  ) {}

  // ---------------------------------------------------------------- yemek kataloğu

  async listDishes(query: ListDishesQueryDto): Promise<Paginated<DishAdminDto>> {
    const where: Prisma.DishWhereInput = {
      deletedAt: null,
      ...(query.category ? { category: query.category } : {}),
      ...(query.search
        ? {
            OR: [...new Set([query.search, query.search.toLocaleLowerCase('tr-TR')])].map(
              (term) => ({ name: { contains: term, mode: 'insensitive' as const } }),
            ),
          }
        : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.dish.findMany({
        where,
        include: { _count: { select: { mealItems: true } } },
        orderBy: [{ category: 'asc' }, { name: 'asc' }],
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.dish.count({ where }),
    ]);
    const ratings = await this.comments.summaries(
      'MEAL',
      rows.map((r) => r.id),
    );
    return Paginated.of(
      rows.map((row) => ({
        id: row.id,
        name: row.name,
        category: row.category,
        calories: row.calories,
        isVegetarian: row.isVegetarian,
        servedCount: row._count.mealItems,
        average: ratings.get(row.id)?.average ?? null,
        ratingCount: ratings.get(row.id)?.ratingCount ?? 0,
      })),
      total,
      query,
    );
  }

  /** Silinmiş aynı adlı yemek varsa geri getirilir; yayındaki aynı ad 409 */
  async createDish(dto: CreateDishDto, actorId: string): Promise<DishAdminDto> {
    const data = {
      name: dto.name,
      category: dto.category,
      calories: dto.calories ?? null,
      isVegetarian: dto.isVegetarian ?? false,
    };
    const same = await this.prisma.dish.findUnique({ where: { name: dto.name } });
    if (same && !same.deletedAt) throw nameTaken();
    const dish = await this.saveDish(() =>
      same
        ? this.prisma.dish.update({ where: { id: same.id }, data: { ...data, deletedAt: null } })
        : this.prisma.dish.create({ data }),
    );
    await this.audit.log({
      actorId,
      action: 'menu.dish.create',
      targetType: 'DISH',
      targetId: dish.id,
    });
    return this.dishAdminDto(dish.id);
  }

  async updateDish(id: string, dto: UpdateDishDto, actorId: string): Promise<DishAdminDto> {
    await this.dishOrThrow(id);
    await this.saveDish(() => this.prisma.dish.update({ where: { id }, data: dto }));
    await this.audit.log({ actorId, action: 'menu.dish.update', targetType: 'DISH', targetId: id });
    return this.dishAdminDto(id);
  }

  /** Bugünden sonraki bir menüde kullanılıyorsa silinemez; geçmiş menülerde adı görünmeye devam eder */
  async removeDish(id: string, actorId: string, now = new Date()): Promise<void> {
    await this.dishOrThrow(id);
    const upcoming = await this.prisma.mealItem.count({
      where: { dishId: id, meal: { date: { gte: ymdToDb(istanbulYmd(now)) } } },
    });
    if (upcoming > 0) {
      throw new AppException(
        MenuErrorCode.MENU_DISH_IN_USE,
        'Bu yemek bugün veya sonraki bir menüde var; önce menüden çıkarın',
        HttpStatus.CONFLICT,
      );
    }
    await this.prisma.dish.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.audit.log({ actorId, action: 'menu.dish.delete', targetType: 'DISH', targetId: id });
  }

  // ---------------------------------------------------------------- günlük menü

  /** Günün menüsünü baştan yazar: kapalıysa öğünler silinir, değilse öğünler sırayla kaydedilir */
  async saveDay(date: IsoDate, dto: SaveMenuDayDto, actorId: string): Promise<MenuDayDto> {
    if (!isValidYmd(date)) throw invalidDate();
    const ids = [...new Set([...dto.lunch, ...dto.dinner])];
    const found = await this.prisma.dish.count({ where: { id: { in: ids } } });
    if (found !== ids.length) throw dishNotFound();

    const closed = dto.closedReason?.trim() || null;
    await this.prisma.$transaction(async (tx) => {
      await this.writeDay(tx, date, closed ? [] : dto.lunch, closed ? [] : dto.dinner, closed);
    });
    await this.audit.log({
      actorId,
      action: 'menu.day',
      targetType: 'MENU_DAY',
      targetId: date,
      meta: { closed, lunch: dto.lunch.length, dinner: dto.dinner.length },
    });
    return this.dayOf(date);
  }

  /** Bir haftanın menüsünü (kapalı günler dahil) başka haftaya kopyalar; hedefin üzerine yazar */
  async copyWeek(from: IsoDate, to: IsoDate, actorId: string): Promise<MenuWeekDto> {
    if (!isValidYmd(from) || !isValidYmd(to)) throw invalidDate();
    const source = await this.menu.week(from);
    const target = weekStartOf(to);
    await this.prisma.$transaction(async (tx) => {
      for (const [i, day] of source.days.entries()) {
        const ids = (type: MealType) =>
          day.meals.find((m) => m.type === type)?.items.map((d) => d.id) ?? [];
        const reason =
          day.status === 'CLOSED' && day.weekday < 6 ? (day.closedReason ?? null) : null;
        await this.writeDay(tx, addDays(target, i), ids('LUNCH'), ids('DINNER'), reason);
      }
    });
    await this.audit.log({
      actorId,
      action: 'menu.copy_week',
      targetType: 'MENU_WEEK',
      targetId: target,
      meta: { from: source.weekStart },
    });
    return this.menu.week(target);
  }

  /**
   * CSV içe aktarma: her satır "tarih;öğün;yemek1;yemek2;…". Ayraç ; , veya sekme olabilir;
   * başlık satırı atlanır. Bir satır bile hatalıysa hiçbir şey kaydedilmez. Katalogda olmayan
   * yemekler türü adından tahmin edilerek eklenir.
   */
  async importCsv(csv: string, actorId: string): Promise<ImportResultDto> {
    const meals = new Map<string, { date: IsoDate; type: MealType; names: string[] }>();
    const errors: { line: number; message: string }[] = [];
    csv.split(/\r?\n/).forEach((raw, index) => {
      const line = raw.trim();
      if (!line) return;
      const cells = line
        .split(/[;\t]|,(?=\S)/)
        .map((c) => c.trim())
        .filter(Boolean);
      const date = parseDate(cells[0] ?? '');
      if (!date) {
        // İlk satır başlık olabilir ("Tarih;Öğün;…")
        if (index > 0 || /\d/.test(cells[0] ?? '')) {
          errors.push({ line: index + 1, message: `Tarih okunamadı: ${cells[0] ?? ''}` });
        }
        return;
      }
      const type = MEAL_WORDS[foldSearchText(cells[1] ?? '')];
      if (!type) {
        errors.push({ line: index + 1, message: `Öğün Öğle veya Akşam olmalı: ${cells[1] ?? ''}` });
        return;
      }
      const names = [...new Set(cells.slice(2))];
      if (names.length === 0 || names.length > 6) {
        errors.push({ line: index + 1, message: 'Öğünde 1–6 yemek olmalı' });
        return;
      }
      meals.set(`${date}:${type}`, { date, type, names });
    });
    if (errors.length > 0 || meals.size === 0) {
      throw new AppException(
        MenuErrorCode.MENU_IMPORT_INVALID,
        meals.size === 0 && errors.length === 0
          ? 'Dosyada menü satırı yok'
          : 'CSV satırları hatalı',
        HttpStatus.BAD_REQUEST,
        errors,
      );
    }

    const allNames = [...new Set([...meals.values()].flatMap((m) => m.names))];
    const createdDishes: string[] = [];
    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.dish.findMany({ where: { name: { in: allNames } } });
      // Katalogdan silinmiş ama menüde yeniden kullanılan yemekler geri gelir
      await tx.dish.updateMany({
        where: { name: { in: allNames }, deletedAt: { not: null } },
        data: { deletedAt: null },
      });
      const idOf = new Map(existing.map((d) => [d.name, d.id]));
      for (const name of allNames) {
        if (idOf.has(name)) continue;
        const dish = await tx.dish.create({ data: { name, category: guessCategory(name) } });
        idOf.set(name, dish.id);
        createdDishes.push(name);
      }
      for (const { date, type, names } of meals.values()) {
        await tx.menuClosure.deleteMany({ where: { date: ymdToDb(date) } });
        await this.writeMeal(
          tx,
          date,
          type,
          names.map((name) => idOf.get(name) ?? ''),
          MANUAL,
        );
      }
    });
    const days = new Set([...meals.values()].map((m) => m.date)).size;
    await this.audit.log({
      actorId,
      action: 'menu.import',
      targetType: 'MENU',
      targetId: 'csv',
      meta: { meals: meals.size, days, createdDishes },
    });
    return { meals: meals.size, days, createdDishes };
  }

  // ---------------------------------------------------------------- Üniversite Evi

  /**
   * Dışarıdan okunan bir günün menüsünü (Üniversite Evi) öğle ve akşama aynı yemeklerle yazar.
   * Yemekler katalogda adına göre (Türkçe harf ve büyük/küçük harf duyarsız) bulunur; olmayan
   * yemek türü adından tahmin edilerek eklenir. Yemekler tür sırasına dizilir (çorba, ana yemek…).
   * O gün zaten aynı yemekler yazılıysa hiçbir şey değişmez (changed: false).
   */
  async applyDailyMenu(
    date: IsoDate,
    names: string[],
  ): Promise<{ changed: boolean; dishes: string[]; createdDishes: string[] }> {
    if (!isValidYmd(date)) throw invalidDate();
    const catalog = await this.prisma.dish.findMany({
      select: { id: true, name: true, category: true, deletedAt: true },
    });
    const byKey = new Map(catalog.map((dish) => [foldSearchText(dish.name), dish]));
    const picked = names.map((name, order) => {
      const found = byKey.get(foldSearchText(name));
      return {
        name: found?.name ?? name,
        id: found?.id ?? null,
        restore: !!found?.deletedAt,
        category: found?.category ?? guessCategory(name),
        order,
      };
    });
    picked.sort(
      (a, b) =>
        DISH_CATEGORIES.indexOf(a.category) - DISH_CATEGORIES.indexOf(b.category) ||
        a.order - b.order,
    );

    // Değişiklik yoksa yazma (saatlik okumada gereksiz kayıt ve denetim satırı oluşmasın)
    const day = ymdToDb(date);
    const [meals, closure] = await Promise.all([
      this.prisma.meal.findMany({
        where: { date: day },
        include: { items: { orderBy: { sortOrder: 'asc' } } },
      }),
      this.prisma.menuClosure.findUnique({ where: { date: day } }),
    ]);
    const current = (type: MealType) =>
      meals
        .find((meal) => meal.type === type)
        ?.items.map((item) => item.dishId)
        .join(',') ?? '';
    const wanted = picked.map((p) => p.id ?? `new:${p.name}`).join(',');
    const syncedAt = new Date();
    if (!closure && current('LUNCH') === wanted && current('DINNER') === wanted) {
      // Menü aynı: yalnızca "sitede görüldü" anı tazelenir (uygulamada "… kontrol edildi")
      await this.prisma.meal.updateMany({
        where: { date: day },
        data: { source: 'UNIEVI', syncedAt },
      });
      return { changed: false, dishes: picked.map((p) => p.name), createdDishes: [] };
    }

    const createdDishes: string[] = [];
    await this.prisma.$transaction(async (tx) => {
      const ids: string[] = [];
      for (const dish of picked) {
        if (dish.id) {
          if (dish.restore) {
            await tx.dish.update({ where: { id: dish.id }, data: { deletedAt: null } });
          }
          ids.push(dish.id);
          continue;
        }
        const created = await tx.dish.create({
          data: { name: dish.name, category: dish.category },
        });
        createdDishes.push(created.name);
        ids.push(created.id);
      }
      await this.writeDay(tx, date, ids, ids, null, { source: 'UNIEVI', syncedAt });
    });
    await this.audit.log({
      actorId: null,
      action: 'menu.sync',
      targetType: 'MENU_DAY',
      targetId: date,
      meta: { source: 'unievi.firat.edu.tr', dishes: picked.map((p) => p.name), createdDishes },
    });
    return { changed: true, dishes: picked.map((p) => p.name), createdDishes };
  }

  // ---------------------------------------------------------------- ayarlar

  async updateSettings(dto: UpdateMenuSettingsDto, actorId: string): Promise<MenuSettingsDto> {
    const data = {
      ...dto,
      lunchHours: dto.lunchHours.replace('-', '–'),
      dinnerHours: dto.dinnerHours.replace('-', '–'),
    };
    await this.prisma.menuSettings.upsert({
      where: { id: 1 },
      create: { id: 1, ...data },
      update: data,
    });
    await this.audit.log({
      actorId,
      action: 'menu.settings',
      targetType: 'MENU',
      targetId: 'settings',
      meta: { ...data },
    });
    return this.menu.settings();
  }

  // ---------------------------------------------------------------- yardımcılar

  /** origin: panel/CSV/kopyalama elle girilmiş sayılır; Üniversite Evi okuması kaynağıyla yazılır */
  private async writeDay(
    tx: Prisma.TransactionClient,
    date: IsoDate,
    lunch: string[],
    dinner: string[],
    closedReason: string | null,
    origin: MealOrigin = MANUAL,
  ): Promise<void> {
    const day = ymdToDb(date);
    if (closedReason) {
      await tx.menuClosure.upsert({
        where: { date: day },
        create: { date: day, reason: closedReason },
        update: { reason: closedReason },
      });
    } else {
      await tx.menuClosure.deleteMany({ where: { date: day } });
    }
    await this.writeMeal(tx, date, 'LUNCH', lunch, origin);
    await this.writeMeal(tx, date, 'DINNER', dinner, origin);
  }

  private async writeMeal(
    tx: Prisma.TransactionClient,
    date: IsoDate,
    type: MealType,
    dishIds: string[],
    origin: MealOrigin,
  ): Promise<void> {
    const key = { date: ymdToDb(date), type };
    if (dishIds.length === 0) {
      await tx.meal.deleteMany({ where: key });
      return;
    }
    const meal = await tx.meal.upsert({
      where: { date_type: key },
      create: { ...key, ...origin },
      update: origin,
    });
    await tx.mealItem.deleteMany({ where: { mealId: meal.id } });
    await tx.mealItem.createMany({
      data: dishIds.map((dishId, sortOrder) => ({ mealId: meal.id, dishId, sortOrder })),
    });
  }

  private async dayOf(date: IsoDate): Promise<MenuDayDto> {
    const week = await this.menu.week(date);
    const day = week.days.find((d) => d.date === date);
    if (!day) throw invalidDate();
    return day;
  }

  private async dishOrThrow(id: string) {
    const dish = await this.prisma.dish.findFirst({ where: { id, deletedAt: null } });
    if (!dish) throw dishNotFound();
    return dish;
  }

  private async dishAdminDto(id: string): Promise<DishAdminDto> {
    const row = await this.prisma.dish.findUniqueOrThrow({
      where: { id },
      include: { _count: { select: { mealItems: true } } },
    });
    const rating = (await this.comments.summaries('MEAL', [id])).get(id);
    return {
      id: row.id,
      name: row.name,
      category: row.category,
      calories: row.calories,
      isVegetarian: row.isVegetarian,
      servedCount: row._count.mealItems,
      average: rating?.average ?? null,
      ratingCount: rating?.ratingCount ?? 0,
    };
  }

  /** Aynı adlı yemek varsa (eşzamanlı istek) 409 */
  private async saveDish<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw nameTaken();
      }
      throw error;
    }
  }
}

const nameTaken = () =>
  new AppException(
    MenuErrorCode.MENU_DISH_NAME_TAKEN,
    'Bu adla bir yemek zaten var',
    HttpStatus.CONFLICT,
  );
