import type { PrismaClient } from '../../src/generated/prisma/client.js';
import type { DishCategory, MealType } from '../../src/generated/prisma/enums.js';
import { addDays, istanbulYmd, weekStartOf, ymdToDb } from '../../src/modules/menu/menu-dates.js';

type SampleDish = [name: string, category: DishCategory, calories: number, vegetarian?: boolean];

/** Yemek kataloğu (örnek kaloriler) */
const DISHES: SampleDish[] = [
  ['Mercimek çorbası', 'SOUP', 180, true],
  ['Ezogelin çorbası', 'SOUP', 170, true],
  ['Yayla çorbası', 'SOUP', 160, true],
  ['Tarhana çorbası', 'SOUP', 150, true],
  ['Domates çorbası', 'SOUP', 140, true],
  ['Etli kuru fasulye', 'MAIN', 410],
  ['Fırın tavuk', 'MAIN', 380],
  ['Tavuk sote', 'MAIN', 350],
  ['Karnıyarık', 'MAIN', 420],
  ['İzmir köfte', 'MAIN', 450],
  ['Etli nohut', 'MAIN', 400],
  ['Harput köftesi', 'MAIN', 430],
  ['Orman kebabı', 'MAIN', 430],
  ['Sebzeli makarna', 'MAIN', 380, true],
  ['Zeytinyağlı taze fasulye', 'MAIN', 220, true],
  ['Biber dolması', 'MAIN', 300],
  ['Pirinç pilavı', 'SIDE', 320, true],
  ['Bulgur pilavı', 'SIDE', 290, true],
  ['Şehriyeli pilav', 'SIDE', 330, true],
  ['Patates püresi', 'SIDE', 250, true],
  ['Su böreği', 'SIDE', 350, true],
  ['Mevsim salata', 'SALAD', 80, true],
  ['Cacık', 'SALAD', 90, true],
  ['Çoban salata', 'SALAD', 70, true],
  ['Sütlaç', 'DESSERT', 240, true],
  ['Revani', 'DESSERT', 310, true],
  ['Orcik', 'DESSERT', 250, true],
  ['Meyve', 'DESSERT', 90, true],
  ['Ayran', 'DRINK', 70, true],
  ['Komposto', 'DRINK', 110, true],
];

/** Hafta içi günlerin öğle ve akşam menüsü; haftalar bu sırayla döner */
const ROTATION: Record<MealType, string[][]> = {
  LUNCH: [
    ['Mercimek çorbası', 'Etli kuru fasulye', 'Pirinç pilavı', 'Ayran'],
    ['Yayla çorbası', 'Tavuk sote', 'Bulgur pilavı', 'Cacık'],
    ['Ezogelin çorbası', 'İzmir köfte', 'Patates püresi', 'Mevsim salata'],
    ['Tarhana çorbası', 'Etli nohut', 'Pirinç pilavı', 'Revani'],
    ['Domates çorbası', 'Orman kebabı', 'Şehriyeli pilav', 'Ayran'],
  ],
  DINNER: [
    ['Ezogelin çorbası', 'Fırın tavuk', 'Bulgur pilavı', 'Sütlaç'],
    ['Mercimek çorbası', 'Karnıyarık', 'Pirinç pilavı', 'Çoban salata'],
    ['Yayla çorbası', 'Sebzeli makarna', 'Mevsim salata', 'Komposto'],
    ['Domates çorbası', 'Harput köftesi', 'Su böreği', 'Orcik'],
    ['Tarhana çorbası', 'Biber dolması', 'Cacık', 'Meyve'],
  ],
};

/** Resmî tatiller (ay-gün): o günler yemekhane kapalı */
const HOLIDAYS: Record<string, string> = {
  '01-01': 'Yılbaşı',
  '04-23': 'Ulusal Egemenlik ve Çocuk Bayramı',
  '05-01': 'Emek ve Dayanışma Günü',
  '05-19': 'Atatürk’ü Anma, Gençlik ve Spor Bayramı',
  '07-15': 'Demokrasi ve Millî Birlik Günü',
  '08-30': 'Zafer Bayramı',
  '10-29': 'Cumhuriyet Bayramı',
};

/**
 * menu örnek verisi — Sahibi: Üye 5. Tekrar çalıştırılabilir: katalog doluysa dokunmaz.
 * Geçen hafta, bu hafta ve sonraki iki hafta için hafta içi öğle + akşam menüsü; tatiller kapalı.
 */
export async function seedMenu(prisma: PrismaClient): Promise<void> {
  if ((await prisma.dish.count()) > 0) return;

  await prisma.menuSettings.upsert({
    where: { id: 1 },
    create: { id: 1, studentPriceKurus: 4500, staffPriceKurus: 9000 },
    update: {},
  });
  await prisma.dish.createMany({
    data: DISHES.map(([name, category, calories, isVegetarian]) => ({
      name,
      category,
      calories,
      isVegetarian: isVegetarian ?? false,
    })),
  });
  const idOf = new Map(
    (await prisma.dish.findMany({ select: { id: true, name: true } })).map((d) => [d.name, d.id]),
  );

  const firstWeek = addDays(weekStartOf(istanbulYmd(new Date())), -7);
  for (let week = 0; week < 4; week++) {
    for (let day = 0; day < 5; day++) {
      const date = addDays(firstWeek, week * 7 + day);
      const holiday = HOLIDAYS[date.slice(5)];
      if (holiday) {
        await prisma.menuClosure.create({ data: { date: ymdToDb(date), reason: holiday } });
        continue;
      }
      for (const type of ['LUNCH', 'DINNER'] as const) {
        // Haftadan haftaya biraz kaydırarak tekrar etmesin
        const names = ROTATION[type][(day + week) % 5] ?? [];
        await prisma.meal.create({
          data: {
            date: ymdToDb(date),
            type,
            items: {
              create: names.map((name, sortOrder) => ({ dishId: idOf.get(name) ?? '', sortOrder })),
            },
          },
        });
      }
    }
  }
}
