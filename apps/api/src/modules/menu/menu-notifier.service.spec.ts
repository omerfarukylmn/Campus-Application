import type { ConfigService } from '@nestjs/config';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { NotificationsService } from '../notifications/notifications.service.js';
import { MenuNotifierService } from './menu-notifier.service.js';

function setup(lunchItems = [{ dish: { name: 'Mercimek çorbası' } }, { dish: { name: 'Pilav' } }]) {
  const prisma = {
    meal: { findUnique: vi.fn().mockResolvedValue({ items: lunchItems }) },
    menuClosure: { findUnique: vi.fn().mockResolvedValue(null) },
    menuSettings: {
      upsert: vi.fn().mockResolvedValue({ studentPriceKurus: 4500 }),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
  };
  const notifications = { broadcast: vi.fn() };
  const service = new MenuNotifierService(
    prisma as unknown as PrismaService,
    notifications as unknown as NotificationsService,
    { get: vi.fn() } as unknown as ConfigService,
  );
  return { prisma, notifications, service };
}

// İstanbul 11:00 = UTC 08:00
const at = (utc: string) => new Date(`2026-11-23T${utc}:00Z`);

describe('MenuNotifierService', () => {
  it('10:30’dan sonra bir kez gönderir', async () => {
    const { notifications, service } = setup();
    expect(await service.notifyToday(at('08:00'))).toBe(true);
    expect(notifications.broadcast).toHaveBeenCalledWith({
      type: 'MENU',
      title: 'Bugün öğle yemeğinde',
      body: 'Mercimek çorbası, Pilav · 45,00 TL',
      route: '/menu',
    });
  });

  it('saat dışında ve gönderildiyse göndermez', async () => {
    const { prisma, notifications, service } = setup();
    expect(await service.notifyToday(at('07:00'))).toBe(false);
    expect(await service.notifyToday(at('11:00'))).toBe(false);
    prisma.menuSettings.updateMany.mockResolvedValueOnce({ count: 0 });
    expect(await service.notifyToday(at('08:00'))).toBe(false);
    expect(notifications.broadcast).not.toHaveBeenCalled();
  });

  it('öğle menüsü yoksa veya tatilse göndermez', async () => {
    const empty = setup([]);
    expect(await empty.service.notifyToday(at('08:00'))).toBe(false);
    const holiday = setup();
    holiday.prisma.menuClosure.findUnique.mockResolvedValueOnce({ reason: 'Bayram' });
    expect(await holiday.service.notifyToday(at('08:00'))).toBe(false);
  });
});
