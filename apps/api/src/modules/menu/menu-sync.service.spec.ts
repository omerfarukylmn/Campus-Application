import type { ConfigService } from '@nestjs/config';
import type { AuditService } from '../../common/index.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { WebPageFetcher } from '../announcements/web-page.fetcher.js';
import type { CommentsService } from '../comments/comments.service.js';
import { MenuAdminService } from './menu-admin.service.js';
import { MenuSyncService } from './menu-sync.service.js';
import { MenuErrorCode } from './menu.errors.js';
import type { MenuService } from './menu.service.js';

const PAGE = `<section><h3>Günün Menüsü</h3><h4>16 Ekim 2026 Cuma</h4>
<p>BİBER DOLMASI</p><p>M.ÇORBA</p><p>İRMİK HELVASI</p><p>YOĞURT</p></section>`;

const catalog = [
  { id: 'soup', name: 'Mercimek çorbası', category: 'SOUP', deletedAt: null },
  { id: 'main', name: 'Biber dolması', category: 'MAIN', deletedAt: null },
];

function setup(existing: { type: string; items: { dishId: string }[] }[] = []) {
  const tx = {
    dish: {
      update: vi.fn(),
      create: vi.fn(async ({ data }: { data: { name: string; category: string } }) => ({
        id: `new-${data.name}`,
        name: data.name,
      })),
    },
    menuClosure: { deleteMany: vi.fn(), upsert: vi.fn() },
    meal: { deleteMany: vi.fn(), upsert: vi.fn().mockResolvedValue({ id: 'm1' }) },
    mealItem: { deleteMany: vi.fn(), createMany: vi.fn() },
  };
  const prisma = {
    dish: { findMany: vi.fn().mockResolvedValue(catalog) },
    meal: {
      findMany: vi.fn().mockResolvedValue(existing),
      updateMany: vi.fn().mockResolvedValue({ count: 2 }),
    },
    menuClosure: { findUnique: vi.fn().mockResolvedValue(null) },
    $transaction: vi.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
  };
  const audit = { log: vi.fn() };
  const admin = new MenuAdminService(
    prisma as unknown as PrismaService,
    audit as unknown as AuditService,
    {} as MenuService,
    {} as CommentsService,
  );
  const fetcher = { get: vi.fn().mockResolvedValue(PAGE) };
  const service = new MenuSyncService(fetcher as unknown as WebPageFetcher, admin, {
    get: () => 'test',
  } as unknown as ConfigService);
  return { tx, prisma, audit, fetcher, service };
}

describe('MenuSyncService (Üniversite Evi)', () => {
  it('günün menüsünü öğle ve akşama aynı yazar; katalogdakini kullanır, olmayanı ekler', async () => {
    const { tx, audit, service } = setup();
    const result = await service.sync();
    expect(result).toMatchObject({
      date: '2026-10-16',
      changed: true,
      // Tür sırası: çorba, ana yemek, salata (yoğurt), tatlı
      dishes: ['Mercimek çorbası', 'Biber dolması', 'Yoğurt', 'İrmik helvası'],
      createdDishes: ['Yoğurt', 'İrmik helvası'],
    });
    const written = tx.mealItem.createMany.mock.calls.map(([arg]) =>
      (arg as { data: { dishId: string }[] }).data.map((d) => d.dishId),
    );
    expect(written).toEqual([
      ['soup', 'main', 'new-Yoğurt', 'new-İrmik helvası'],
      ['soup', 'main', 'new-Yoğurt', 'new-İrmik helvası'],
    ]);
    expect(
      tx.meal.upsert.mock.calls.map(([arg]) => (arg as { create: { type: string } }).create.type),
    ).toEqual(['LUNCH', 'DINNER']);
    // Öğünler kaynağıyla yazılır: uygulamada "Üniversite Evi'nden" görünür
    expect(tx.meal.upsert.mock.calls[0]?.[0]).toMatchObject({
      create: { source: 'UNIEVI', syncedAt: expect.any(Date) },
      update: { source: 'UNIEVI', syncedAt: expect.any(Date) },
    });
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'menu.sync', actorId: null, targetId: '2026-10-16' }),
    );
  });

  it('menü zaten aynıysa yemekler yazılmaz; yalnızca kontrol anı tazelenir', async () => {
    const PAGE_KNOWN = `<h3>Günün Menüsü</h3><h4>16 Ekim 2026</h4><p>M.ÇORBA</p><p>BİBER DOLMASI</p>`;
    const items = [{ dishId: 'soup' }, { dishId: 'main' }];
    const { tx, prisma, audit, fetcher, service } = setup([
      { type: 'LUNCH', items },
      { type: 'DINNER', items },
    ]);
    fetcher.get.mockResolvedValue(PAGE_KNOWN);
    const result = await service.sync();
    expect(result.changed).toBe(false);
    expect(tx.mealItem.createMany).not.toHaveBeenCalled();
    expect(audit.log).not.toHaveBeenCalled();
    expect(prisma.meal.updateMany).toHaveBeenCalledWith({
      where: { date: expect.any(Date) },
      data: { source: 'UNIEVI', syncedAt: expect.any(Date) },
    });
  });

  it('site açılmazsa veya menü bulunamazsa MENU_SYNC_FAILED; menüye dokunulmaz', async () => {
    const { tx, fetcher, service } = setup();
    fetcher.get.mockRejectedValueOnce(new Error('Site 503 yanıtı verdi'));
    await expect(service.sync()).rejects.toMatchObject({ code: MenuErrorCode.MENU_SYNC_FAILED });
    fetcher.get.mockResolvedValueOnce('<html><body>Bakım</body></html>');
    await expect(service.sync()).rejects.toMatchObject({ code: MenuErrorCode.MENU_SYNC_FAILED });
    expect(tx.mealItem.createMany).not.toHaveBeenCalled();
  });

  it('haftalık menüdeki her günü ayrı yazar', async () => {
    const { tx, fetcher, service } = setup();
    fetcher.get.mockResolvedValue(`<p>Haftalık Menü</p>
      <h4>19 Ekim 2026, Pazartesi</h4><p>MERCİMEK ÇORBA</p><p>BİBER DOLMASI</p>
      <h4>20 Ekim 2026, Salı Bugün</h4><p>YAYLA ÇORBA</p><p>ORMAN KEBAP</p>
      <a href="https://ebys.firat.edu.tr">https://ebys.firat.edu.tr</a>`);
    const result = await service.sync();
    expect(result.days.map((d) => [d.date, d.dishes])).toEqual([
      ['2026-10-19', ['Mercimek çorbası', 'Biber dolması']],
      ['2026-10-20', ['Yayla çorbası', 'Orman kebap']],
    ]);
    expect(result.changed).toBe(true);
    expect(result.createdDishes).toEqual(['Yayla çorbası', 'Orman kebap']);
    // Her gün öğle ve akşam: 2 gün × 2 öğün
    expect(tx.meal.upsert).toHaveBeenCalledTimes(4);
  });

  it('aynı anda gelen iki okuma isteği siteyi bir kez okur', async () => {
    const { fetcher, service } = setup();
    const [a, b] = await Promise.all([service.sync(), service.sync()]);
    expect(a).toBe(b);
    expect(fetcher.get).toHaveBeenCalledTimes(1);
  });
});
