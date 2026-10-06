import type { AuditService } from '../../common/index.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { CommentsService } from '../comments/comments.service.js';
import { guessCategory, MenuAdminService } from './menu-admin.service.js';
import type { MenuService } from './menu.service.js';

function setup() {
  const tx = {
    dish: {
      findMany: vi.fn().mockResolvedValue([{ id: 'd1', name: 'Mercimek çorbası' }]),
      updateMany: vi.fn(),
      create: vi.fn(async ({ data }: { data: { name: string } }) => ({ id: `new-${data.name}` })),
    },
    menuClosure: { deleteMany: vi.fn(), upsert: vi.fn() },
    meal: { deleteMany: vi.fn(), upsert: vi.fn().mockResolvedValue({ id: 'm1' }) },
    mealItem: { deleteMany: vi.fn(), createMany: vi.fn() },
  };
  const prisma = {
    dish: { count: vi.fn().mockResolvedValue(2) },
    mealItem: { count: vi.fn().mockResolvedValue(0) },
    $transaction: vi.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
  };
  const audit = { log: vi.fn() };
  const menu = {
    week: vi.fn().mockResolvedValue({ days: [{ date: '2026-11-23', status: 'OPEN', meals: [] }] }),
  };
  const service = new MenuAdminService(
    prisma as unknown as PrismaService,
    audit as unknown as AuditService,
    menu as unknown as MenuService,
    {} as CommentsService,
  );
  return { tx, prisma, audit, service };
}

describe('MenuAdminService', () => {
  it('yemek türünü adından tahmin eder', () => {
    expect(guessCategory('Ezogelin Çorbası')).toBe('SOUP');
    expect(guessCategory('Şalgam')).toBe('DRINK');
    expect(guessCategory('Kemalpaşa tatlısı')).toBe('DESSERT');
    expect(guessCategory('Şehriyeli pilav')).toBe('SIDE');
    expect(guessCategory('Cacık')).toBe('SALAD');
    expect(guessCategory('Hünkar beğendi')).toBe('MAIN');
  });

  it('kapalı gün: tatil kaydedilir, öğünler silinir', async () => {
    const { tx, service } = setup();
    await service.saveDay(
      '2026-11-23',
      { closedReason: ' Bakım ', lunch: ['d1'], dinner: ['d2'] },
      'admin',
    );
    expect(tx.menuClosure.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ create: expect.objectContaining({ reason: 'Bakım' }) }),
    );
    expect(tx.meal.deleteMany).toHaveBeenCalledTimes(2);
    expect(tx.mealItem.createMany).not.toHaveBeenCalled();
  });

  it('açık gün: öğünler sırayla yazılır, tatil kaydı silinir', async () => {
    const { tx, service } = setup();
    await service.saveDay('2026-11-23', { lunch: ['d2', 'd1'], dinner: [] }, 'admin');
    expect(tx.menuClosure.deleteMany).toHaveBeenCalled();
    expect(tx.mealItem.createMany).toHaveBeenCalledWith({
      data: [
        { mealId: 'm1', dishId: 'd2', sortOrder: 0 },
        { mealId: 'm1', dishId: 'd1', sortOrder: 1 },
      ],
    });
  });

  it('olmayan yemek 404, geçersiz gün 400', async () => {
    const { prisma, service } = setup();
    prisma.dish.count.mockResolvedValueOnce(1);
    await expect(
      service.saveDay('2026-11-23', { lunch: ['d1', 'x'], dinner: [] }, 'admin'),
    ).rejects.toMatchObject({ code: 'MENU_DISH_NOT_FOUND' });
    await expect(
      service.saveDay('2026-11-31', { lunch: [], dinner: [] }, 'admin'),
    ).rejects.toMatchObject({ code: 'MENU_INVALID_DATE' });
  });

  it('CSV: başlık atlanır, eksik yemekler eklenir', async () => {
    const { tx, service } = setup();
    const result = await service.importCsv(
      'Tarih;Öğün;Yemekler\n23.11.2026;Öğle;Mercimek çorbası;Hünkar beğendi\n2026-11-23;AKŞAM;Hünkar beğendi',
      'admin',
    );
    expect(result).toEqual({ meals: 2, days: 1, createdDishes: ['Hünkar beğendi'] });
    expect(tx.dish.create).toHaveBeenCalledWith({
      data: { name: 'Hünkar beğendi', category: 'MAIN' },
    });
  });

  it('CSV: hatalı satırlar listelenir, hiçbir şey yazılmaz', async () => {
    const { prisma, service } = setup();
    await expect(
      service.importCsv('2026-11-23;Kahvaltı;Peynir\n2026-11-24;Öğle', 'admin'),
    ).rejects.toMatchObject({
      code: 'MENU_IMPORT_INVALID',
      details: [
        { line: 1, message: expect.stringContaining('Öğün') },
        { line: 2, message: expect.stringContaining('1–6') },
      ],
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('gelecek menüdeki yemek silinmez', async () => {
    const { prisma, service } = setup();
    Object.assign(prisma.dish, { findFirst: vi.fn().mockResolvedValue({ id: 'd1' }) });
    prisma.mealItem.count.mockResolvedValueOnce(1);
    await expect(service.removeDish('d1', 'admin')).rejects.toMatchObject({
      code: 'MENU_DISH_IN_USE',
    });
  });
});
