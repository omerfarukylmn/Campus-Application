import {
  HttpStatus,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppException } from '../../common/index.js';
import { WebPageFetcher } from '../announcements/web-page.fetcher.js';
import type { MenuSyncResultDto } from './dto/menu-admin.dto.js';
import { MenuAdminService } from './menu-admin.service.js';
import { istanbulYmd, weekStartOf } from './menu-dates.js';
import { MenuErrorCode } from './menu.errors.js';
import { parseDailyMenu, UNIEVI_URL } from './unievi-html.js';

export { UNIEVI_URL };
/** Saatte bir okunur (sayfa küçük; menü genelde sabah güncellenir) */
const INTERVAL_MS = 60 * 60 * 1000;
/** Çekip yenilemede site en fazla bu sıklıkla okunur (herkes çekince siteye yük binmesin) */
const REFRESH_MIN_MS = 2 * 60 * 1000;
/** Sunucu açıldıktan bu kadar sonra ilk okuma */
const FIRST_RUN_MS = 20 * 1000;

/**
 * Üniversite Evi'nin "Günün Menüsü" kutusunu okuyup yemekhane menüsüne yazar. Sahibi: Üye 5
 * Okunan yemekler öğle ve akşam öğününe aynı yazılır (Üniversite Evi tek menü yayımlar).
 * Saatte bir çalışır; panelden "Üniversite Evi'nden çek" ile ya da uygulamada bu haftanın menüsü
 * çekip yenilenince (en fazla 2 dakikada bir) hemen de çalışır.
 * Site açılmazsa ya da kutu okunamazsa menüye dokunulmaz, neden loglanır.
 */
@Injectable()
export class MenuSyncService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(MenuSyncService.name);
  private timers: ReturnType<typeof setTimeout>[] = [];
  private lastAttemptAt = 0;
  /** Aynı anda gelen okuma istekleri tek okumayı bekler */
  private running?: Promise<MenuSyncResultDto>;

  constructor(
    private readonly fetcher: WebPageFetcher,
    private readonly admin: MenuAdminService,
    private readonly config: ConfigService,
  ) {}

  onApplicationBootstrap(): void {
    if (this.config.get<string>('NODE_ENV') === 'test') return;
    const run = () =>
      void this.sync().catch((error: unknown) =>
        this.logger.warn(
          `Üniversite Evi menüsü okunamadı: ${error instanceof Error ? error.message : String(error)}`,
        ),
      );
    const first = setTimeout(run, FIRST_RUN_MS);
    const every = setInterval(run, INTERVAL_MS);
    first.unref();
    every.unref();
    this.timers = [first, every];
  }

  onModuleDestroy(): void {
    for (const timer of this.timers) clearTimeout(timer);
  }

  sync(): Promise<MenuSyncResultDto> {
    this.running ??= this.read().finally(() => {
      this.running = undefined;
    });
    return this.running;
  }

  /**
   * Uygulamada menü çekip yenilenince: istenen hafta bu haftaysa ve son okumadan 2 dakika geçtiyse
   * site hemen okunur. Okunamazsa menü yine gösterilir (hata yalnızca loglanır).
   */
  async refreshIfStale(date?: string, now = new Date()): Promise<void> {
    if (this.config.get<string>('NODE_ENV') === 'test') return;
    const thisWeek = weekStartOf(istanbulYmd(now));
    if (date && weekStartOf(date) !== thisWeek) return;
    if (now.getTime() - this.lastAttemptAt < REFRESH_MIN_MS) return;
    await this.sync().catch((error: unknown) =>
      this.logger.warn(
        `Üniversite Evi menüsü okunamadı: ${error instanceof Error ? error.message : String(error)}`,
      ),
    );
  }

  private async read(): Promise<MenuSyncResultDto> {
    this.lastAttemptAt = Date.now();
    let html: string;
    try {
      html = await this.fetcher.get(UNIEVI_URL);
    } catch (error) {
      throw syncFailed(
        `Üniversite Evi sitesi açılamadı (${error instanceof Error ? error.message : String(error)}).`,
      );
    }
    const menu = parseDailyMenu(html);
    if (!menu) {
      throw syncFailed(
        'Üniversite Evi sayfasında "Günün Menüsü" bulunamadı; site değişmiş olabilir. Menüyü panelden girin.',
      );
    }
    const result = await this.admin.applyDailyMenu(menu.date, menu.dishes);
    if (result.changed) {
      this.logger.log(`Üniversite Evi menüsü yazıldı (${menu.date}): ${result.dishes.join(', ')}`);
    }
    return { date: menu.date, source: UNIEVI_URL, ...result };
  }
}

const syncFailed = (message: string) =>
  new AppException(MenuErrorCode.MENU_SYNC_FAILED, message, HttpStatus.BAD_GATEWAY);
