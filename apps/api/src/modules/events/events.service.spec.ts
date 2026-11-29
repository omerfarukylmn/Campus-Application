import type { AuthUser, UserLifecycleService } from '../../common/index.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { CommunitiesService } from '../communities/communities.service.js';
import { EventsErrorCode } from './events.errors.js';
import { EventsService } from './events.service.js';

const future = new Date(Date.now() + 86_400_000);
const event = {
  id: 'e1',
  communityId: 'c1',
  status: 'APPROVED',
  cancelledAt: null,
  endsAt: future,
  attendeeCount: 5,
};

function setup() {
  const tx = {
    event: {
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      findUniqueOrThrow: vi.fn().mockResolvedValue({ attendeeCount: 6 }),
      update: vi.fn().mockResolvedValue({ attendeeCount: 4 }),
    },
    eventAttendee: {
      create: vi.fn(),
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
  };
  const prisma = {
    event: {
      findFirst: vi.fn().mockResolvedValue(event),
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
      fields: { capacity: 'capacity-ref' },
    },
    eventAttendee: { findUnique: vi.fn().mockResolvedValue(null) },
    $transaction: vi.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
  };
  const communities = { canManage: vi.fn().mockResolvedValue(false) };
  const lifecycle = { onUserDeleted: vi.fn() };
  const service = new EventsService(
    prisma as unknown as PrismaService,
    communities as unknown as CommunitiesService,
    lifecycle as unknown as UserLifecycleService,
  );
  return { prisma, tx, communities, service };
}

const page = { page: 1, limit: 20, skip: 0 };

describe('EventsService', () => {
  it('keşfet yalnızca onaylı, iptal edilmemiş ve bitmemiş etkinlikleri yakından uzağa sıralar', async () => {
    const { prisma, service } = setup();
    await service.list({ ...page, category: 'TALK' } as never);
    const args = prisma.event.findMany.mock.calls[0][0];
    expect(args.where).toMatchObject({
      status: 'APPROVED',
      deletedAt: null,
      cancelledAt: null,
      category: 'TALK',
      community: { deletedAt: null, isActive: true },
    });
    expect(args.where.endsAt.gte).toBeInstanceOf(Date);
    expect(args.orderBy).toEqual({ startsAt: 'asc' });
  });

  it('katılım kontenjanı tek koşullu güncellemeyle kontrol eder', async () => {
    const { tx, service } = setup();
    expect(await service.attend('e1', 'u1')).toEqual({ attending: true, attendeeCount: 6 });
    expect(tx.event.updateMany).toHaveBeenCalledWith({
      where: { id: 'e1', OR: [{ capacity: null }, { attendeeCount: { lt: 'capacity-ref' } }] },
      data: { attendeeCount: { increment: 1 } },
    });
    expect(tx.eventAttendee.create).toHaveBeenCalledWith({ data: { eventId: 'e1', userId: 'u1' } });
  });

  it('kontenjan doluysa EVENT_FULL', async () => {
    const { tx, service } = setup();
    tx.event.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.attend('e1', 'u1')).rejects.toMatchObject({
      code: EventsErrorCode.EVENT_FULL,
    });
    expect(tx.eventAttendee.create).not.toHaveBeenCalled();
  });

  it('zaten katılıyorsa sayıyı değiştirmez', async () => {
    const { prisma, tx, service } = setup();
    prisma.eventAttendee.findUnique.mockResolvedValue({ eventId: 'e1', userId: 'u1' });
    expect(await service.attend('e1', 'u1')).toEqual({ attending: true, attendeeCount: 5 });
    expect(tx.event.updateMany).not.toHaveBeenCalled();
  });

  it('iptal edilmiş veya bitmiş etkinliğe katılınamaz', async () => {
    const { prisma, service } = setup();
    prisma.event.findFirst.mockResolvedValue({ ...event, cancelledAt: new Date() });
    await expect(service.attend('e1', 'u1')).rejects.toMatchObject({
      code: EventsErrorCode.EVENT_NOT_JOINABLE,
    });
    prisma.event.findFirst.mockResolvedValue({ ...event, endsAt: new Date(Date.now() - 1000) });
    await expect(service.leave('e1', 'u1')).rejects.toMatchObject({
      code: EventsErrorCode.EVENT_NOT_JOINABLE,
    });
  });

  it('vazgeçince sayı bir azalır', async () => {
    const { tx, service } = setup();
    expect(await service.leave('e1', 'u1')).toEqual({ attending: false, attendeeCount: 4 });
    expect(tx.event.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { attendeeCount: { decrement: 1 } } }),
    );
  });

  it('yayında olmayan etkinliği yalnızca yönetici, admin ve moderatör görür', async () => {
    const { prisma, communities, service } = setup();
    const draft = {
      ...event,
      startsAt: future,
      status: 'DRAFT',
      attendees: [],
      community: { _count: { followers: 0 }, followers: [], managers: [] },
    };
    prisma.event.findFirst.mockResolvedValue(draft);
    const student: AuthUser = { id: 'u1', roles: ['STUDENT'] };
    await expect(service.findOne('e1', student)).rejects.toMatchObject({
      code: EventsErrorCode.EVENT_NOT_FOUND,
    });
    const moderator: AuthUser = { id: 'u2', roles: ['MODERATOR'] };
    await expect(service.findOne('e1', moderator)).resolves.toMatchObject({ canManage: false });
    communities.canManage.mockResolvedValue(true);
    await expect(service.findOne('e1', student)).resolves.toMatchObject({ canManage: true });
  });
});
