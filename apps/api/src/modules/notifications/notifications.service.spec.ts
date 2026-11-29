import type { AuditService, UserLifecycleService } from '../../common/index.js';
import { NotificationType } from '../../generated/prisma/enums.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsErrorCode } from './notifications.errors.js';
import { NotificationsService } from './notifications.service.js';
import type { PushService } from './push.service.js';

function setup() {
  const prisma = {
    user: {
      findMany: vi.fn().mockResolvedValue([{ id: 'u1' }, { id: 'u2' }]),
      count: vi.fn().mockResolvedValue(2),
    },
    notification: {
      createMany: vi.fn().mockResolvedValue({ count: 2 }),
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      deleteMany: vi.fn(),
    },
    notificationSetting: {
      findUnique: vi.fn().mockResolvedValue(null),
      upsert: vi.fn().mockResolvedValue({ disabledTypes: ['CAMPAIGN'] }),
      deleteMany: vi.fn(),
    },
    deviceToken: {
      upsert: vi.fn(),
      deleteMany: vi.fn(),
      count: vi.fn().mockResolvedValue(3),
    },
    $transaction: vi.fn(),
  };
  const push = { send: vi.fn().mockResolvedValue(undefined) };
  const audit = { log: vi.fn() };
  const lifecycle = { onUserDeleted: vi.fn() };
  const service = new NotificationsService(
    prisma as unknown as PrismaService,
    push as unknown as PushService,
    audit as unknown as AuditService,
    lifecycle as unknown as UserLifecycleService,
  );
  return { prisma, push, audit, lifecycle, service };
}

const input = {
  type: NotificationType.EVENT,
  title: 'Etkinlik yarın',
  body: 'Yapay Zekâ Zirvesi',
  route: '/events/e1',
};

describe('NotificationsService', () => {
  it('notify: kutuya yazar, telefona gönderir ve alıcı sayısını döndürür', async () => {
    const { prisma, push, service } = setup();

    const sent = await service.notify(['u1', 'u2', 'u1'], input);

    expect(sent).toBe(2);
    const where = prisma.user.findMany.mock.calls[0][0].where;
    expect(where).toMatchObject({
      id: { in: ['u1', 'u2'] },
      deletedAt: null,
      suspendedAt: null,
      isEmailVerified: true,
    });
    // Türü kapatanlar hariç tutulur
    expect(JSON.stringify(where.OR)).toContain('"has":"EVENT"');
    expect(prisma.notification.createMany).toHaveBeenCalledWith({
      data: [
        {
          userId: 'u1',
          type: 'EVENT',
          title: 'Etkinlik yarın',
          body: 'Yapay Zekâ Zirvesi',
          route: '/events/e1',
        },
        {
          userId: 'u2',
          type: 'EVENT',
          title: 'Etkinlik yarın',
          body: 'Yapay Zekâ Zirvesi',
          route: '/events/e1',
        },
      ],
    });
    expect(push.send).toHaveBeenCalledWith(
      { user: where },
      expect.objectContaining({ title: 'Etkinlik yarın' }),
    );
  });

  it('alıcı yoksa hiçbir şey yazmaz', async () => {
    const { prisma, push, service } = setup();
    prisma.user.findMany.mockResolvedValue([]);

    expect(await service.notify(['u1'], input)).toBe(0);
    expect(prisma.notification.createMany).not.toHaveBeenCalled();
    expect(push.send).not.toHaveBeenCalled();
  });

  it('sistem bildirimi tercihlere bakmadan herkese gider ve işlem kaydına yazılır', async () => {
    const { prisma, audit, service } = setup();

    const result = await service.adminBroadcast({ title: 'Bakım', body: 'Bu gece 02:00' }, 'admin');

    expect(result).toEqual({ recipients: 2 });
    expect(prisma.user.findMany.mock.calls[0][0].where.OR).toBeUndefined();
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'notifications.broadcast',
        meta: expect.objectContaining({ recipients: 2 }),
      }),
    );
  });

  it('başkasının veya olmayan bildirimi okundu yapmaya çalışınca 404', async () => {
    const { prisma, service } = setup();
    prisma.notification.updateMany.mockResolvedValue({ count: 0 });
    prisma.notification.count.mockResolvedValue(0);

    await expect(service.markRead('u1', 'n9')).rejects.toMatchObject({
      code: NotificationsErrorCode.NOTIFICATION_NOT_FOUND,
    });
  });

  it('zaten okunmuş bildirim için hata vermez', async () => {
    const { prisma, service } = setup();
    prisma.notification.updateMany.mockResolvedValue({ count: 0 });
    prisma.notification.count.mockResolvedValue(1);

    await expect(service.markRead('u1', 'n1')).resolves.toBeUndefined();
  });

  it('tercih kaydı yoksa her şey açıktır', async () => {
    const { service } = setup();
    expect(await service.settings('u1')).toEqual({ disabledTypes: [] });
  });

  it('telefon başka kullanıcıdaysa bu kullanıcıya geçer', async () => {
    const { prisma, service } = setup();
    await service.registerDevice('u2', { token: 'ExponentPushToken[abc]', platform: 'ios' });
    expect(prisma.deviceToken.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { token: 'ExponentPushToken[abc]' },
        update: expect.objectContaining({ userId: 'u2' }),
      }),
    );
  });

  it('hesap silinince kullanıcının bildirimlerini temizlemek için kaydolur', () => {
    const { lifecycle, service } = setup();
    service.onModuleInit();
    expect(lifecycle.onUserDeleted).toHaveBeenCalledTimes(1);
  });
});
