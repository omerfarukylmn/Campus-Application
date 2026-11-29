import type { AuditService, AuthUser } from '../../common/index.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { CommunitiesService } from '../communities/communities.service.js';
import type { MediaService } from '../media/media.service.js';
import type { NotificationsService } from '../notifications/notifications.service.js';
import type { PlacesService } from '../places/places.service.js';
import { assertDates, EventsManageService } from './events-manage.service.js';
import { EventsErrorCode } from './events.errors.js';
import type { EventsService } from './events.service.js';

const hour = 3_600_000;
const later = (h: number) => new Date(Date.now() + h * hour);
const manager: AuthUser = { id: 'm1', roles: ['STUDENT'] };

function setup(status = 'DRAFT') {
  const current = {
    id: 'e1',
    communityId: 'c1',
    status,
    title: 'Atölye',
    description: 'Açıklama metni yeterince uzun.',
    location: 'Lab 1',
    startsAt: later(48),
    endsAt: later(50),
    cancelledAt: null,
    coverUrl: null as string | null,
  };
  const prisma = {
    event: {
      findFirst: vi.fn().mockResolvedValue(current),
      create: vi.fn().mockResolvedValue({ id: 'e1' }),
      update: vi.fn(),
    },
    eventAttendee: { findMany: vi.fn().mockResolvedValue([{ userId: 'a1' }, { userId: 'a2' }]) },
  };
  const audit = { log: vi.fn() };
  const communities = {
    assertCanManage: vi.fn(),
    getActiveOrThrow: vi.fn().mockResolvedValue({ name: 'IEEE Fırat' }),
  };
  const notifications = { notify: vi.fn(), notifyReviewers: vi.fn() };
  const events = { findOne: vi.fn().mockResolvedValue({ id: 'e1' }) };
  const places = { getActiveOrThrow: vi.fn().mockResolvedValue({ id: 'p1', name: 'Kütüphane' }) };
  const media = {
    claim: vi.fn(async (_u: string, urls: string[]) => urls.map((u) => `${u}?kalici`)),
    release: vi.fn(),
  };
  const service = new EventsManageService(
    prisma as unknown as PrismaService,
    audit as unknown as AuditService,
    communities as unknown as CommunitiesService,
    notifications as unknown as NotificationsService,
    events as unknown as EventsService,
    places as unknown as PlacesService,
    media as unknown as MediaService,
  );
  return { prisma, audit, communities, notifications, places, media, current, service };
}

const ORIGIN = 'https://api.ornek.com';

const input = {
  communityId: 'c1',
  title: 'Arduino Atölyesi',
  description: 'Sensörlerle küçük bir proje yapıyoruz.',
  category: 'WORKSHOP' as const,
  startsAt: later(24).toISOString(),
  endsAt: later(27).toISOString(),
  location: 'Lab 3',
};

describe('EventsManageService', () => {
  it('yönetici yetkisini kontrol eder ve taslak oluşturur; submit ile onaya gider', async () => {
    const { prisma, communities, service } = setup();
    await service.create(input, manager, ORIGIN);
    expect(communities.assertCanManage).toHaveBeenCalledWith(manager, 'c1');
    expect(prisma.event.create.mock.calls[0][0].data).toMatchObject({
      status: 'DRAFT',
      submittedAt: null,
      createdById: 'm1',
      priceKurus: null,
    });
    expect(prisma.event.create.mock.calls[0][0].data.searchText).toContain('ieee firat');

    await service.create({ ...input, submit: true, priceKurus: 0 }, manager, ORIGIN);
    expect(prisma.event.create.mock.calls[1][0].data).toMatchObject({ status: 'PENDING' });
    expect(prisma.event.create.mock.calls[1][0].data.submittedAt).toBeInstanceOf(Date);
  });

  it('onaya gönderilince moderatör ve yöneticilere haber verilir (gönderen hariç)', async () => {
    const { notifications, service } = setup();
    await service.create(input, manager, ORIGIN);
    expect(notifications.notifyReviewers).not.toHaveBeenCalled();
    await service.create({ ...input, submit: true }, manager, ORIGIN);
    expect(notifications.notifyReviewers).toHaveBeenCalledWith(
      {
        title: 'Onay bekleyen etkinlik',
        body: 'Arduino Atölyesi · IEEE Fırat',
        route: '/events/e1',
      },
      'm1',
    );
  });

  it('haritadaki nokta denetlenir, kapak fotoğrafı sahiplenilir', async () => {
    const { prisma, places, media, service } = setup();
    await service.create(
      { ...input, placeId: 'p1', coverUrl: 'https://api.ornek.com/api/v1/media/files/event/k.jpg' },
      manager,
      ORIGIN,
    );
    expect(places.getActiveOrThrow).toHaveBeenCalledWith('p1');
    expect(media.claim).toHaveBeenCalledWith(
      'm1',
      ['https://api.ornek.com/api/v1/media/files/event/k.jpg'],
      'EVENT',
      ORIGIN,
    );
    expect(prisma.event.create.mock.calls[0][0].data).toMatchObject({
      placeId: 'p1',
      coverUrl: 'https://api.ornek.com/api/v1/media/files/event/k.jpg?kalici',
    });
  });

  it('düzenlemede kapak değişirse eskisi bırakılır; aynıysa dokunulmaz', async () => {
    const { prisma, media, current, service } = setup();
    current.coverUrl = 'https://api.ornek.com/eski.jpg';
    await service.update('e1', { coverUrl: 'https://api.ornek.com/eski.jpg' }, manager, ORIGIN);
    expect(media.claim).not.toHaveBeenCalled();
    expect(prisma.event.update.mock.calls[0][0].data.coverUrl).toBeUndefined();

    await service.update('e1', { coverUrl: null }, manager, ORIGIN);
    expect(media.release).toHaveBeenCalledWith(['https://api.ornek.com/eski.jpg']);
    expect(prisma.event.update.mock.calls[1][0].data.coverUrl).toBeNull();
  });

  it('onaydaki ve yayındaki etkinlik düzenlenemez', async () => {
    for (const status of ['PENDING', 'APPROVED']) {
      const { service } = setup(status);
      await expect(
        service.update('e1', { title: 'Yeni başlık' }, manager, ORIGIN),
      ).rejects.toMatchObject({
        code: EventsErrorCode.EVENT_NOT_EDITABLE,
      });
    }
  });

  it('reddedilen etkinlik düzeltilip yeniden gönderilebilir', async () => {
    const { prisma, service } = setup('REJECTED');
    await service.update(
      'e1',
      { description: 'Düzeltilmiş açıklama metni.', submit: true },
      manager,
      ORIGIN,
    );
    expect(prisma.event.update.mock.calls[0][0].data).toMatchObject({ status: 'PENDING' });
  });

  it('yalnızca yayındaki etkinlik iptal edilir ve katılanlara bildirilir', async () => {
    const draft = setup('DRAFT');
    await expect(draft.service.cancel('e1', 'Gerekçe metni', manager)).rejects.toMatchObject({
      code: EventsErrorCode.EVENT_NOT_CANCELLABLE,
    });
    const { notifications, service } = setup('APPROVED');
    await service.cancel('e1', 'Konuşmacı gelemiyor', manager);
    expect(notifications.notify).toHaveBeenCalledWith(
      ['a1', 'a2'],
      expect.objectContaining({
        type: 'EVENT',
        title: 'Etkinlik iptal edildi',
        route: '/events/e1',
      }),
    );
  });

  it('yayındaki etkinlik silinemez', async () => {
    const { service } = setup('APPROVED');
    await expect(service.remove('e1', manager)).rejects.toMatchObject({
      code: EventsErrorCode.EVENT_NOT_EDITABLE,
    });
  });
});

describe('assertDates', () => {
  const now = new Date('2026-10-06T12:00:00Z');
  const at = (h: number) => new Date(now.getTime() + h * hour);
  const message = (s: number, e: number) => {
    try {
      assertDates(at(s), at(e), now);
      return null;
    } catch (error) {
      return (error as Error).message;
    }
  };

  it('geçmiş, ters ve 7 günden uzun etkinliği reddeder', () => {
    expect(message(-1, 2)).toBe('Başlangıç zamanı gelecekte olmalı');
    expect(message(5, 4)).toBe('Bitiş, başlangıçtan sonra olmalı');
    expect(message(1, 1 + 24 * 8)).toBe('Etkinlik en fazla 7 gün sürebilir');
    expect(message(1, 3)).toBeNull();
  });
});
