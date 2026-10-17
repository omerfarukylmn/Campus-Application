import type { PrismaService } from '../../prisma/prisma.service.js';
import type { CommentsService } from '../comments/comments.service.js';
import { MenuService } from './menu.service.js';

const dish = (id: string, name: string, calories: number | null) => ({
  id,
  name,
  category: 'MAIN',
  calories,
  isVegetarian: false,
});
const meal = (
  date: string,
  type: 'LUNCH' | 'DINNER',
  dishes: ReturnType<typeof dish>[],
  syncedAt: Date | null = null,
) => ({
  id: `${date}-${type}`,
  date: new Date(`${date}T00:00:00Z`),
  type,
  source: syncedAt ? 'UNIEVI' : 'MANUAL',
  syncedAt,
  items: dishes.map((d, i) => ({ dishId: d.id, sortOrder: i, dish: d })),
});
const checkedAt = new Date('2026-11-23T08:15:00Z');

function setup() {
  const prisma = {
    meal: {
      findMany: vi
        .fn()
        .mockResolvedValue([
          meal('2026-11-23', 'DINNER', [dish('d2', 'Fırın tavuk', 380)], checkedAt),
          meal(
            '2026-11-23',
            'LUNCH',
            [dish('d1', 'Mercimek çorbası', 180), dish('d3', 'Ayran', null)],
            checkedAt,
          ),
          meal('2026-11-24', 'LUNCH', [dish('d1', 'Mercimek çorbası', 180)]),
          meal('2026-11-25', 'LUNCH', []),
        ]),
    },
    menuClosure: {
      findMany: vi
        .fn()
        .mockResolvedValue([{ date: new Date('2026-11-24T00:00:00Z'), reason: 'Bakım' }]),
    },
    menuSettings: { findUnique: vi.fn().mockResolvedValue(null) },
  };
  const comments = {
    summaries: vi.fn().mockResolvedValue(new Map([['d2', { average: 4.5, ratingCount: 2 }]])),
  };
  const service = new MenuService(
    prisma as unknown as PrismaService,
    comments as unknown as CommentsService,
  );
  return { prisma, comments, service };
}

describe('MenuService', () => {
  it('hafta: açık, tatil, boş öğün, hafta sonu ve girilmemiş gün', async () => {
    const { service } = setup();
    const week = await service.week('2026-11-26', new Date('2026-11-23T09:00:00Z'));
    expect(week.weekStart).toBe('2026-11-23');
    expect(week.studentPriceKurus).toBe(4500);
    expect(week.days.map((d) => d.status)).toEqual([
      'OPEN',
      'CLOSED',
      'NOT_PUBLISHED',
      'NOT_PUBLISHED',
      'NOT_PUBLISHED',
      'CLOSED',
      'CLOSED',
    ]);
    expect(week.days[0]?.isToday).toBe(true);
    expect(week.days[1]).toMatchObject({ closedReason: 'Bakım', meals: [] });
    expect(week.days[6]?.closedReason).toBe('Hafta sonu yemek çıkmıyor');
    // Kaynak: Üniversite Evi'nden okunan gün ve kontrol anı; menüsü olmayan günde boş
    expect(week.days[0]).toMatchObject({
      source: 'UNIEVI',
      syncedAt: '2026-11-23T08:15:00.000Z',
    });
    expect(week.days[2]).toMatchObject({ source: null, syncedAt: null });
    expect(week.sourceUrl).toBe('https://unievi.firat.edu.tr/tr');
  });

  it('öğünler öğle → akşam sıralı; kalori toplamı ve puanlar', async () => {
    const { service } = setup();
    const week = await service.week('2026-11-23', new Date('2026-11-23T09:00:00Z'));
    const day = week.days[0];
    expect(day?.meals.map((m) => m.type)).toEqual(['LUNCH', 'DINNER']);
    expect(day?.meals[0]).toMatchObject({ hours: '11:30–14:00', totalCalories: 180 });
    expect(day?.meals[1]?.items[0]).toMatchObject({
      name: 'Fırın tavuk',
      average: 4.5,
      ratingCount: 2,
    });
  });

  it('geçersiz tarih 400', async () => {
    const { service } = setup();
    await expect(service.week('2026-02-30')).rejects.toMatchObject({ code: 'MENU_INVALID_DATE' });
  });
});
