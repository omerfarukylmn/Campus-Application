import type { ConfigService } from '@nestjs/config';
import type { AuditService } from '../../common/index.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { CommunitiesService } from '../communities/communities.service.js';
import type { NotificationsService } from '../notifications/notifications.service.js';
import { EventsReviewService } from './events-review.service.js';
import { EventsErrorCode } from './events.errors.js';

const now = new Date('2026-10-06T12:00:00Z');
const event = {
  id: 'e1',
  communityId: 'c1',
  createdById: 'm2',
  title: 'Arduino Atölyesi',
  location: 'Lab 3',
  status: 'PENDING',
  startsAt: new Date(Date.now() + 86_400_000),
  endsAt: new Date(Date.now() + 90_000_000),
};
const adminRow = {
  ...event,
  status: 'APPROVED',
  category: 'WORKSHOP',
  description: 'x',
  capacity: null,
  priceKurus: null,
  coverUrl: null,
  attendeeCount: 0,
  cancelledAt: null,
  cancelReason: null,
  rejectReason: null,
  submittedAt: null,
  reviewedAt: now,
  community: { id: 'c1', name: 'IEEE Fırat', logoUrl: null },
  createdBy: null,
};

function setup() {
  const prisma = {
    event: {
      findFirst: vi.fn().mockResolvedValue(event),
      findMany: vi.fn().mockResolvedValue([]),
      update: vi.fn().mockResolvedValue(adminRow),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    eventAttendee: { findMany: vi.fn().mockResolvedValue([{ userId: 'a1' }]) },
  };
  const audit = { log: vi.fn() };
  const communities = {
    managerIds: vi.fn().mockResolvedValue(['m1', 'm2']),
    followerIds: vi.fn().mockResolvedValue(['m1', 'f1', 'f2']),
  };
  const notifications = { notify: vi.fn() };
  const config = { get: vi.fn().mockReturnValue('test') };
  const service = new EventsReviewService(
    prisma as unknown as PrismaService,
    audit as unknown as AuditService,
    communities as unknown as CommunitiesService,
    notifications as unknown as NotificationsService,
    config as unknown as ConfigService,
  );
  return { prisma, audit, notifications, service };
}

describe('EventsReviewService', () => {
  it('onaylayınca yöneticilere ve (yönetici olmayan) takipçilere bildirir', async () => {
    const { prisma, audit, notifications, service } = setup();
    await service.approve('e1', 'admin');
    expect(prisma.event.update.mock.calls[0][0].data).toMatchObject({
      status: 'APPROVED',
      rejectReason: null,
    });
    expect(audit.log).toHaveBeenCalledWith(expect.objectContaining({ action: 'events.approve' }));
    expect(notifications.notify).toHaveBeenNthCalledWith(
      1,
      ['m1', 'm2'],
      expect.objectContaining({ title: 'Etkinliğin onaylandı' }),
    );
    expect(notifications.notify).toHaveBeenNthCalledWith(
      2,
      ['f1', 'f2'],
      expect.objectContaining({
        type: 'COMMUNITY',
        title: 'IEEE Fırat yeni bir etkinlik paylaştı',
      }),
    );
  });

  it('onay beklemeyen etkinlik onaylanamaz ve reddedilemez', async () => {
    const { prisma, service } = setup();
    prisma.event.findFirst.mockResolvedValue({ ...event, status: 'DRAFT' });
    await expect(service.approve('e1', 'admin')).rejects.toMatchObject({
      code: EventsErrorCode.EVENT_NOT_PENDING,
    });
    await expect(service.reject('e1', 'Gerekçe yazısı', 'admin')).rejects.toMatchObject({
      code: EventsErrorCode.EVENT_NOT_PENDING,
    });
  });

  it('reddedince gerekçeyi saklar ve düzenleme ekranına giden bildirim gönderir', async () => {
    const { prisma, notifications, service } = setup();
    await service.reject('e1', 'Salon belgesi eksik.', 'admin');
    expect(prisma.event.update.mock.calls[0][0].data).toMatchObject({
      status: 'REJECTED',
      rejectReason: 'Salon belgesi eksik.',
    });
    expect(notifications.notify).toHaveBeenCalledWith(
      ['m1', 'm2'],
      expect.objectContaining({ route: '/events/edit/e1' }),
    );
  });

  it('hatırlatmayı katılımcılara bir kez gönderir', async () => {
    const { prisma, notifications, service } = setup();
    prisma.event.findMany.mockResolvedValue([event]);
    expect(await service.sendReminders(now)).toBe(1);
    expect(prisma.event.updateMany).toHaveBeenCalledWith({
      where: { id: 'e1', reminderSentAt: null },
      data: { reminderSentAt: now },
    });
    expect(notifications.notify).toHaveBeenCalledWith(
      ['a1'],
      expect.objectContaining({ title: 'Etkinlik yaklaşıyor' }),
    );

    prisma.event.updateMany.mockResolvedValue({ count: 0 });
    notifications.notify.mockClear();
    expect(await service.sendReminders(now)).toBe(0);
    expect(notifications.notify).not.toHaveBeenCalled();
  });
});
