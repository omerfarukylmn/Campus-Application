import type { AuditService } from '../../common/index.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { PlacesErrorCode } from './places.errors.js';
import { PlacesService } from './places.service.js';

const place = {
  id: 'p1',
  name: 'Merkez Yemekhane',
  category: 'FOOD',
  description: 'Öğle ve akşam',
  lat: 38.6771,
  lng: 39.1989,
  locationHint: 'Kütüphanenin güneyi',
  openingHours: '11:30–14:00',
  phone: null,
  photos: [],
  isActive: true,
  updatedAt: new Date('2026-10-01T00:00:00Z'),
};

function setup() {
  const prisma = {
    place: {
      findMany: vi.fn().mockResolvedValue([place]),
      findFirst: vi.fn().mockResolvedValue(place),
      count: vi.fn().mockResolvedValue(1),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        ...place,
        ...data,
        id: 'new',
        updatedAt: new Date(),
        _count: { tourStops: 0 },
      })),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        ...place,
        ...data,
        _count: { tourStops: 1 },
      })),
    },
    tourStop: {
      findMany: vi.fn().mockResolvedValue([{ tour: { id: 't1', title: 'İlk gün turu' } }]),
      count: vi.fn().mockResolvedValue(0),
    },
  };
  const audit = { log: vi.fn() };
  const service = new PlacesService(
    prisma as unknown as PrismaService,
    audit as unknown as AuditService,
  );
  return { prisma, audit, service };
}

describe('PlacesService', () => {
  it('harita listesi: yalnızca aktifler, tür ve Türkçe harf duyarsız arama süzgeci', async () => {
    const { prisma, service } = setup();
    const list = await service.list({ category: 'FOOD', search: 'YEMEKHANE' });
    expect(list).toEqual([
      {
        id: 'p1',
        name: 'Merkez Yemekhane',
        category: 'FOOD',
        lat: 38.6771,
        lng: 39.1989,
        locationHint: 'Kütüphanenin güneyi',
      },
    ]);
    const where = prisma.place.findMany.mock.calls[0]?.[0].where;
    expect(where).toMatchObject({
      deletedAt: null,
      isActive: true,
      category: 'FOOD',
      searchText: { contains: 'yemekhane' },
    });
  });

  it('ayrıntı: yayındaki turları da döner; pasif/silinmiş nokta 404', async () => {
    const { prisma, service } = setup();
    const detail = await service.findOne('p1');
    expect(detail.tours).toEqual([{ id: 't1', title: 'İlk gün turu' }]);
    expect(prisma.tourStop.findMany.mock.calls[0]?.[0].where).toMatchObject({
      tour: { deletedAt: null, isPublished: true },
    });
    prisma.place.findFirst.mockResolvedValueOnce(null);
    await expect(service.findOne('yok')).rejects.toMatchObject({
      code: PlacesErrorCode.PLACE_NOT_FOUND,
    });
  });

  it('ekle: arama metni ad, tarif ve tür adından; kayıt denetime yazılır', async () => {
    const { prisma, audit, service } = setup();
    const created = await service.create(
      { name: 'Kampüs Eczanesi', category: 'HEALTH', lat: 38.67, lng: 39.2 },
      'admin',
    );
    expect(prisma.place.create.mock.calls[0]?.[0].data.searchText).toBe('kampus eczanesi  saglik ');
    expect(created.tourCount).toBe(0);
    expect(audit.log).toHaveBeenCalledWith(expect.objectContaining({ action: 'places.create' }));
  });

  it('düzenle: arama metni yeni adla güncellenir', async () => {
    const { prisma, service } = setup();
    await service.update('p1', { name: 'Yeni Yemekhane' }, 'admin');
    expect(prisma.place.update.mock.calls[0]?.[0].data.searchText).toContain('yeni yemekhane');
  });

  it('sil: bir turun durağıysa 409, değilse yumuşak silme', async () => {
    const { prisma, service } = setup();
    prisma.tourStop.count.mockResolvedValueOnce(2);
    await expect(service.remove('p1', 'admin')).rejects.toMatchObject({
      code: PlacesErrorCode.PLACE_IN_TOUR,
    });
    await service.remove('p1', 'admin');
    expect(prisma.place.update.mock.calls[0]?.[0].data.deletedAt).toBeInstanceOf(Date);
  });
});
