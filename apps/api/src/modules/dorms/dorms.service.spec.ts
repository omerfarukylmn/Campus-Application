import type { AuthUser, UserLifecycleService } from '../../common/index.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { CommentsService } from '../comments/comments.service.js';
import type { NotificationsService } from '../notifications/notifications.service.js';
import { DormsErrorCode } from './dorms.errors.js';
import { priceOf } from './dorms.mapper.js';
import { DormsService, roomsCreateData, sameSnapshot } from './dorms.service.js';

const tariffRow = {
  id: 1,
  period: '2026-2027',
  source: 'Basında yer alan tarife',
  isOfficial: false,
  note: '',
  updatedAt: new Date('2026-09-08T00:00:00Z'),
  tiers: [6, 1, 2, 3, 4, 5].map((tier) => ({ tier, priceKurus: 90_000 + tier * 10_000 })),
};

const base = {
  description: '',
  address: null,
  phone: null,
  email: null,
  website: null,
  capacity: null,
  amenities: [],
  photos: [],
  kykTier: null,
  priceNote: null,
  priceSource: null,
  pricesUpdatedAt: null,
  hasVacancy: null,
  placeId: null,
  isActive: true,
  searchText: '',
  createdAt: new Date(),
  updatedAt: new Date(),
  deletedAt: null,
};
const room = (priceKurus: number | null) => ({
  id: `r${priceKurus}`,
  dormId: 'p',
  name: 'Oda',
  description: '',
  capacity: 2,
  priceKurus,
  isAvailable: null,
  sortOrder: 0,
});
// Kampüse yakın: KYK (1.100 m civarı) · uzak: özel
const kyk = {
  ...base,
  id: 'k',
  name: 'Sare Ana',
  type: 'KYK',
  gender: 'FEMALE',
  lat: 38.6747,
  lng: 39.1847,
  rooms: [],
};
const cheap = {
  ...base,
  id: 'c',
  name: 'Ucuz',
  type: 'PRIVATE',
  gender: 'MALE',
  lat: 38.66,
  lng: 39.13,
  rooms: [room(800_000)],
};
const unknown = {
  ...base,
  id: 'u',
  name: 'Bilinmez',
  type: 'PRIVATE',
  gender: 'MALE',
  lat: 38.6786,
  lng: 39.1955,
  rooms: [room(null)],
};

function setup() {
  const prisma = {
    kykTariff: { findUnique: vi.fn().mockResolvedValue(tariffRow) },
    dorm: {
      findMany: vi.fn().mockResolvedValue([kyk, cheap, unknown]),
      findFirst: vi.fn().mockResolvedValue(cheap),
    },
    dormManager: { count: vi.fn().mockResolvedValue(0) },
    savedDorm: { findMany: vi.fn().mockResolvedValue([]) },
    dormRevision: {
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        id: 'rev',
        status: 'PENDING',
        rejectReason: null,
        reviewedAt: null,
        createdAt: new Date(),
        author: null,
        ...data,
      })),
      update: vi.fn(),
    },
  };
  const comments = { summaries: vi.fn().mockResolvedValue(new Map()) };
  const notifications = { notifyReviewers: vi.fn() };
  const service = new DormsService(
    prisma as unknown as PrismaService,
    comments as unknown as CommentsService,
    { onUserDeleted: vi.fn() } as unknown as UserLifecycleService,
    notifications as unknown as NotificationsService,
  );
  return { prisma, notifications, service };
}

const query = (extra: Record<string, unknown> = {}) =>
  ({ page: 1, limit: 20, skip: 0, ...extra }) as never;

describe('DormsService', () => {
  it('KYK fiyatı tariften: tipi bilinmiyorsa en düşük–en yüksek, biliniyorsa o tip', () => {
    const tariff = { ...tariffRow, updatedAt: '', tiers: tariffRow.tiers };
    expect(priceOf({ ...kyk, type: 'KYK' } as never, tariff).range).toEqual({
      minKurus: 100_000,
      maxKurus: 150_000,
    });
    expect(priceOf({ ...kyk, kykTier: 3 } as never, tariff)).toEqual({
      range: { minKurus: 120_000, maxKurus: 120_000 },
      unofficial: true,
    });
    expect(priceOf(unknown as never, tariff).range).toBeNull();
  });

  it('liste: varsayılan kampüse yakın önce, fiyat sırasında bilinmeyen en sonda', async () => {
    const { service } = setup();
    const near = await service.list(query());
    expect(near.items.map((d) => d.id)).toEqual(['u', 'k', 'c']);
    const byPrice = await service.list(query({ order: 'price' }));
    expect(byPrice.items.map((d) => d.id)).toEqual(['k', 'c', 'u']);
  });

  it('fiyat süzgeci bandla kesişenleri bırakır; fiyatı bilinmeyen çıkar', async () => {
    const { service } = setup();
    const mid = await service.list(query({ price: 'FROM_2000_TO_10000' }));
    expect(mid.items.map((d) => d.id)).toEqual(['c']);
    expect(mid.meta.total).toBe(1);
    const low = await service.list(query({ price: 'UNDER_2000' }));
    expect(low.items.map((d) => d.id)).toEqual(['k']);
  });

  it('misafir "kaydettiklerim" ister: boş liste, veritabanına gidilmez', async () => {
    const { prisma, service } = setup();
    const result = await service.list(query({ saved: true }));
    expect(result.meta.total).toBe(0);
    expect(prisma.dorm.findMany).not.toHaveBeenCalled();
  });

  it('pasif yurt: herkese 404', async () => {
    const { prisma, service } = setup();
    prisma.dorm.findFirst.mockResolvedValue({ ...cheap, isActive: false });
    await expect(service.findOne('c')).rejects.toMatchObject({
      code: DormsErrorCode.DORM_NOT_FOUND,
    });
  });

  it('yetkili olmayan talep gönderemez', async () => {
    const { service } = setup();
    await expect(
      service.submitRevision('c', { hasVacancy: true }, { id: 'x', roles: ['STUDENT'] }),
    ).rejects.toMatchObject({ code: DormsErrorCode.DORM_FORBIDDEN });
  });

  it('talep: gönderilmeyen alanlar yurdun bilgisiyle dolar; değişiklik yoksa 400', async () => {
    const { prisma, service } = setup();
    prisma.dormManager.count.mockResolvedValue(1);
    const manager: AuthUser = { id: 'm', roles: ['STUDENT'] };
    await expect(service.submitRevision('c', {}, manager)).rejects.toMatchObject({
      code: DormsErrorCode.DORM_REVISION_NO_CHANGES,
    });
    const revision = await service.submitRevision('c', { hasVacancy: true }, manager);
    expect(revision.changes).toMatchObject({ hasVacancy: true, rooms: [{ priceKurus: 800_000 }] });
    expect(revision.current.hasVacancy).toBeNull();
  });

  it('bekleyen talep varsa yenisi onun yerine geçer', async () => {
    const { prisma, service } = setup();
    prisma.dormManager.count.mockResolvedValue(1);
    prisma.dormRevision.findFirst.mockResolvedValue({ id: 'old' });
    prisma.dormRevision.update.mockResolvedValue({
      id: 'old',
      dormId: 'c',
      status: 'PENDING',
      changes: {},
      rejectReason: null,
      reviewedAt: null,
      createdAt: new Date(),
      author: null,
    });
    await service.submitRevision('c', { priceNote: '10 ay' }, { id: 'm', roles: [] });
    expect(prisma.dormRevision.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'old' } }),
    );
    expect(prisma.dormRevision.create).not.toHaveBeenCalled();
  });

  it('KYK odalarına fiyat yazılmaz; sıra korunur', () => {
    const rooms = [
      { name: 'A', priceKurus: 500_000 },
      { name: 'B', priceKurus: 600_000 },
    ];
    expect(roomsCreateData('KYK', rooms).map((r) => [r.priceKurus, r.sortOrder])).toEqual([
      [null, 0],
      [null, 1],
    ]);
    expect(roomsCreateData('PRIVATE', rooms)[1]?.priceKurus).toBe(600_000);
  });

  it('karşılaştırmada imkân sırası ve oda kimliği önemsiz', () => {
    const snap = {
      description: '',
      phone: null,
      email: null,
      website: null,
      amenities: ['WIFI', 'MEALS'],
      priceNote: null,
      hasVacancy: null,
      photos: [],
      rooms: [
        { id: 'x', name: 'A', description: '', capacity: 2, priceKurus: 1, isAvailable: null },
      ],
    };
    expect(
      sameSnapshot(snap, {
        ...snap,
        amenities: ['MEALS', 'WIFI'],
        rooms: [{ ...snap.rooms[0]!, id: '' }],
      }),
    ).toBe(true);
    expect(sameSnapshot(snap, { ...snap, hasVacancy: false })).toBe(false);
  });
});
