import type { ConfigService } from '@nestjs/config';
import type { ContentModerationService, UserLifecycleService } from '../../common/index.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { MediaService } from '../media/media.service.js';
import type { NotificationsService } from '../notifications/notifications.service.js';
import { ListingsErrorCode } from './listings.errors.js';
import { statusOf } from './listings.mapper.js';
import { ListingsService, shortName } from './listings.service.js';

const now = new Date('2026-10-08T10:00:00Z');
const day = 24 * 60 * 60 * 1000;

function setup() {
  const prisma = {
    listing: {
      count: vi.fn().mockResolvedValue(0),
      findFirst: vi.fn().mockResolvedValue({ id: 'l1', ownerId: 'owner', title: 'Masa' }),
      findMany: vi.fn().mockResolvedValue([]),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    listingInterest: { createMany: vi.fn().mockResolvedValue({ count: 1 }) },
    user: { findUnique: vi.fn().mockResolvedValue({ fullName: 'Zeynep Nur Demir' }) },
  };
  const notifications = { notify: vi.fn() };
  const service = new ListingsService(
    prisma as unknown as PrismaService,
    { claim: vi.fn(), release: vi.fn() } as unknown as MediaService,
    notifications as unknown as NotificationsService,
    { onUserDeleted: vi.fn() } as unknown as UserLifecycleService,
    { get: vi.fn() } as unknown as ConfigService,
    { assertClean: vi.fn() } as unknown as ContentModerationService,
  );
  return { prisma, notifications, service };
}

const base = {
  priceKurus: null,
  condition: null,
  lostType: null,
  roommateGender: null,
  contactMethod: 'EMAIL' as const,
  contactPhone: null,
  photos: [],
};

describe('ListingsService', () => {
  it('durum: kaldırıldı > kapandı > süresi doldu > yayında', () => {
    const active = { hiddenAt: null, closedAt: null, expiresAt: new Date(now.getTime() + day) };
    expect(statusOf(active, now)).toBe('ACTIVE');
    expect(statusOf({ ...active, expiresAt: now }, now)).toBe('EXPIRED');
    expect(statusOf({ ...active, closedAt: now, expiresAt: now }, now)).toBe('CLOSED');
    expect(statusOf({ ...active, closedAt: now, hiddenAt: now }, now)).toBe('REMOVED');
  });

  it('eşya: fiyat (0 = ücretsiz), durum ve fotoğraf zorunlu; başka türün alanları atılır', () => {
    const { service } = setup();
    expect(() =>
      service.validate({ ...base, kind: 'ITEM', condition: 'GOOD', photos: ['x'] }),
    ).toThrow('Fiyat');
    expect(() => service.validate({ ...base, kind: 'ITEM', priceKurus: 0, photos: ['x'] })).toThrow(
      'durumunu',
    );
    expect(() =>
      service.validate({ ...base, kind: 'ITEM', priceKurus: 0, condition: 'GOOD' }),
    ).toThrow('fotoğraf');
    const ok = service.validate({
      ...base,
      kind: 'ITEM',
      priceKurus: 0,
      condition: 'GOOD',
      photos: ['x'],
      lostType: 'LOST',
      roommateGender: 'ANY',
    });
    expect(ok).toMatchObject({ priceKurus: 0, lostType: null, roommateGender: null });
  });

  it('ev arkadaşı: kira payı ve aranan kişi; kayıp eşya: fiyatsız', () => {
    const { service } = setup();
    expect(() =>
      service.validate({ ...base, kind: 'ROOMMATE', priceKurus: 0, roommateGender: 'ANY' }),
    ).toThrow('kira');
    expect(
      service.validate({ ...base, kind: 'LOST', lostType: 'FOUND', priceKurus: 500 }),
    ).toMatchObject({
      priceKurus: null,
    });
  });

  it('telefon/WhatsApp: cep numarası sadeleşir; e-postada numara tutulmaz', () => {
    const { service } = setup();
    const lost = { ...base, kind: 'LOST' as const, lostType: 'LOST' as const };
    expect(
      service.validate({ ...lost, contactMethod: 'WHATSAPP', contactPhone: '+90 532 418 27 64' })
        .contactPhone,
    ).toBe('05324182764');
    expect(() =>
      service.validate({ ...lost, contactMethod: 'PHONE', contactPhone: '0424 237 00 00' }),
    ).toThrow('cep');
    expect(service.validate({ ...lost, contactPhone: '05324182764' }).contactPhone).toBeNull();
  });

  it('ilgilenme bildirimi kişi başına bir kez, kısaltılmış adla', async () => {
    const { prisma, notifications, service } = setup();
    expect(await service.interest('l1', { id: 'z', roles: ['STUDENT'] }, now)).toEqual({
      notified: true,
    });
    expect(notifications.notify.mock.calls[0]?.[1].body).toMatch(/^Zeynep Nur D\., "Masa"/);
    prisma.listingInterest.createMany.mockResolvedValueOnce({ count: 0 });
    expect(await service.interest('l1', { id: 'z', roles: ['STUDENT'] }, now)).toEqual({
      notified: false,
    });
    await expect(
      service.interest('l1', { id: 'owner', roles: ['STUDENT'] }, now),
    ).rejects.toMatchObject({
      code: ListingsErrorCode.LISTING_OWN,
    });
  });

  it('ev arkadaşı ilanını personel veremez (öğrenciye özel)', async () => {
    const { prisma, service } = setup();
    const roommate = {
      kind: 'ROOMMATE' as const,
      title: 'Ev arkadaşı aranıyor',
      location: 'Üniversite Mahallesi',
      priceKurus: 300000,
      roommateGender: 'ANY' as const,
      contactMethod: 'EMAIL' as const,
    };
    await expect(
      service.create(roommate, { id: 'p', roles: ['STAFF'] }, 'http://x', now),
    ).rejects.toMatchObject({ code: ListingsErrorCode.LISTING_STUDENTS_ONLY });
    expect(prisma.listing.count).not.toHaveBeenCalled();
  });

  it('süresi dolacak ilana bir kez hatırlatma (aynı anda çalışan ikinci sunucu göndermez)', async () => {
    const { prisma, notifications, service } = setup();
    prisma.listing.findMany.mockResolvedValue([
      { id: 'a', ownerId: 'o', title: 'Masa' },
      { id: 'b', ownerId: 'o', title: 'Kitap' },
    ]);
    prisma.listing.updateMany
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });
    await service.remindExpiring(now);
    expect(notifications.notify).toHaveBeenCalledOnce();
    expect(notifications.notify.mock.calls[0]?.[1]).toMatchObject({ route: '/listings/mine' });
  });

  it('kısa ad: soyadın yalnızca baş harfi', () => {
    expect(shortName('Ahmet Kaya')).toBe('Ahmet K.');
    expect(shortName('Ömer Faruk Yelman')).toBe('Ömer Faruk Y.');
    expect(shortName('Ece')).toBe('Ece');
    expect(shortName('Ali ışık')).toBe('Ali I.');
  });
});
