import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { formatPriceKurus, MENU_RULES } from '@kampus/shared';
import { NotificationType } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { istanbulMinutes, istanbulYmd, ymdToDb } from './menu-dates.js';
import { DEFAULT_SETTINGS, mealInclude } from './menu.service.js';

const CHECK_INTERVAL_MS = 5 * 60 * 1000;
const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};
/** Öğle bitince artık gönderilmez (sunucu geç açıldıysa eski haber gitmesin) */
const LATEST = toMinutes('13:30');

/**
 * "Bugün öğle yemeğinde" bildirimi. Sahibi: Üye 5
 * Her sunucu 5 dakikada bir bakar; saat 10:30'u geçtiyse ve bugünün öğle menüsü girildiyse günde bir
 * kez gönderir (MENU türünü kapatanlara gitmez). Önce ayar satırı işaretlenir; aynı anda çalışan
 * ikinci sunucu göndermez.
 */
@Injectable()
export class MenuNotifierService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(MenuNotifierService.name);
  private timer?: ReturnType<typeof setInterval>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly config: ConfigService,
  ) {}

  onApplicationBootstrap(): void {
    if (this.config.get<string>('NODE_ENV') === 'test') return;
    this.timer = setInterval(() => {
      this.notifyToday().catch((error: unknown) =>
        this.logger.error('Menü bildirimi gönderilemedi', error),
      );
    }, CHECK_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  /** Gönderdiyse true */
  async notifyToday(now = new Date()): Promise<boolean> {
    const minutes = istanbulMinutes(now);
    if (minutes < toMinutes(MENU_RULES.NOTIFY_AT) || minutes > LATEST) return false;
    const today = ymdToDb(istanbulYmd(now));
    const lunch = await this.prisma.meal.findUnique({
      where: { date_type: { date: today, type: 'LUNCH' } },
      include: mealInclude,
    });
    if (!lunch || lunch.items.length === 0) return false;
    const closed = await this.prisma.menuClosure.findUnique({ where: { date: today } });
    if (closed) return false;

    const settings = await this.prisma.menuSettings.upsert({
      where: { id: 1 },
      create: { id: 1, ...DEFAULT_SETTINGS },
      update: {},
    });
    const { count } = await this.prisma.menuSettings.updateMany({
      where: { id: 1, OR: [{ lastNotifiedOn: null }, { lastNotifiedOn: { lt: today } }] },
      data: { lastNotifiedOn: today },
    });
    if (count === 0) return false;

    await this.notifications.broadcast({
      type: NotificationType.MENU,
      title: 'Bugün öğle yemeğinde',
      body: `${lunch.items.map((i) => i.dish.name).join(', ')} · ${formatPriceKurus(settings.studentPriceKurus)}`,
      route: '/menu',
    });
    return true;
  }
}
