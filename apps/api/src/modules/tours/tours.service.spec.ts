import type { AuditService } from '../../common/index.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { ToursErrorCode } from './tours.errors.js';
import { ToursService, tourStats } from './tours.service.js';

const placeAt = (id: string, north: number, active = true) => ({
  id,
  name: `Nokta ${id}`,
  category: 'OTHER',
  lat: 38.6775 + north / 111_195,
  lng: 39.1975,
  locationHint: null,
  isActive: active,
  deletedAt: null,
});

const stop = (position: number, place: ReturnType<typeof placeAt>) => ({
  id: `s${position}`,
  position,
  note: `Durak ${position}`,
  placeId: place.id,
  place,
});

const tour = {
  id: 't1',
  title: 'İlk gün turu',
  summary: 'Yeni gelenler için',
  description: '',
  coverUrl: null,
  durationMinutes: null,
  isFeatured: true,
  isPublished: true,
  sortOrder: 0,
  deletedAt: null,
  updatedAt: new Date('2026-10-01T00:00:00Z'),
  // 0 m → 400 m → 800 m; ortadaki nokta pasif
  stops: [stop(1, placeAt('a', 0)), stop(2, placeAt('b', 400, false)), stop(3, placeAt('c', 800))],
};

function setup() {
  const tx = {
    tourStop: { deleteMany: vi.fn(), createMany: vi.fn() },
    tour: {
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({ ...tour, ...data })),
    },
  };
  const prisma = {
    tour: {
      findMany: vi.fn().mockResolvedValue([tour]),
      findFirst: vi.fn().mockResolvedValue(tour),
      count: vi.fn().mockResolvedValue(1),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        ...tour,
        ...data,
        stops: [],
      })),
      update: vi.fn(),
    },
    place: {
      findMany: vi.fn().mockResolvedValue([
        { id: 'a', isActive: true },
        { id: 'c', isActive: true },
      ]),
    },
    $transaction: vi.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
  };
  const audit = { log: vi.fn() };
  const service = new ToursService(
    prisma as unknown as PrismaService,
    audit as unknown as AuditService,
  );
  return { prisma, tx, audit, service };
}

describe('tourStats', () => {
  it('süre girilmediyse yürüme + durak başına 4 dk; girildiyse o', () => {
    const stops = [{ place: placeAt('a', 0) }, { place: placeAt('c', 800) }];
    expect(tourStats(stops, null)).toEqual({ distanceMeters: 800, minutes: 10 + 8 });
    expect(tourStats(stops, 45).minutes).toBe(45);
    expect(tourStats([], null)).toEqual({ distanceMeters: 0, minutes: 0 });
  });
});

describe('ToursService', () => {
  it('liste ve ayrıntı: pasif noktadaki durak atlanır, sıra yeniden numaralanır', async () => {
    const { service } = setup();
    const [summary] = await service.list();
    expect(summary).toMatchObject({ stopCount: 2, distanceMeters: 800 });
    const detail = await service.findOne('t1');
    expect(detail.stops.map((s) => [s.position, s.place.id])).toEqual([
      [1, 'a'],
      [2, 'c'],
    ]);
  });

  it('yayında olmayan tur yalnızca admine görünür', async () => {
    const { prisma, service } = setup();
    prisma.tour.findFirst.mockResolvedValue({ ...tour, isPublished: false });
    await expect(service.findOne('t1')).rejects.toMatchObject({
      code: ToursErrorCode.TOUR_NOT_FOUND,
    });
    await expect(service.findOne('t1', { id: 'u', roles: ['STUDENT'] })).rejects.toMatchObject({
      code: ToursErrorCode.TOUR_NOT_FOUND,
    });
    const preview = await service.findOne('t1', { id: 'a', roles: ['ADMIN'] });
    expect(preview.id).toBe('t1');
  });

  it('duraklar: aynı nokta iki kez olmaz, olmayan nokta reddedilir', async () => {
    const { prisma, service } = setup();
    await expect(
      service.create({ title: 'Tur', stops: [{ placeId: 'a' }, { placeId: 'a' }] }, 'admin'),
    ).rejects.toMatchObject({ code: ToursErrorCode.TOUR_INVALID_STOPS });
    prisma.place.findMany.mockResolvedValueOnce([{ id: 'a', isActive: true }]);
    await expect(
      service.create({ title: 'Tur', stops: [{ placeId: 'a' }, { placeId: 'x' }] }, 'admin'),
    ).rejects.toMatchObject({ code: ToursErrorCode.TOUR_INVALID_STOPS });
  });

  it('yayımlamak için en az 2 aktif durak; taslak tek durakla kaydedilir', async () => {
    const { prisma, service } = setup();
    prisma.place.findMany.mockResolvedValueOnce([{ id: 'a', isActive: true }]);
    await expect(
      service.create({ title: 'Tur', isPublished: true, stops: [{ placeId: 'a' }] }, 'admin'),
    ).rejects.toMatchObject({ code: ToursErrorCode.TOUR_INVALID_STOPS });
    prisma.place.findMany.mockResolvedValueOnce([{ id: 'a', isActive: true }]);
    await service.create({ title: 'Tur', stops: [{ placeId: 'a', note: 'Başla' }] }, 'admin');
    const data = prisma.tour.create.mock.calls[0]?.[0].data;
    expect(data).toMatchObject({
      stops: { create: [{ placeId: 'a', position: 1, note: 'Başla' }] },
    });
    expect(data.searchText).toBe('tur  ');
  });

  it('düzenle: duraklar verilirse baştan yazılır (sıra 1’den)', async () => {
    const { tx, service } = setup();
    await service.update('t1', { stops: [{ placeId: 'c' }, { placeId: 'a' }] }, 'admin');
    expect(tx.tourStop.deleteMany).toHaveBeenCalledWith({ where: { tourId: 't1' } });
    expect(tx.tourStop.createMany.mock.calls[0]?.[0].data).toEqual([
      { tourId: 't1', placeId: 'c', position: 1, note: '' },
      { tourId: 't1', placeId: 'a', position: 2, note: '' },
    ]);
  });

  it('düzenle: duraklar verilmezse dokunulmaz', async () => {
    const { prisma, tx, service } = setup();
    prisma.place.findMany.mockResolvedValueOnce([
      { id: 'a', isActive: true },
      { id: 'b', isActive: false },
      { id: 'c', isActive: true },
    ]);
    await service.update('t1', { title: 'Yeni ad' }, 'admin');
    expect(tx.tourStop.deleteMany).not.toHaveBeenCalled();
    expect(tx.tour.update.mock.calls[0]?.[0].data.searchText).toContain('yeni ad');
  });
});
