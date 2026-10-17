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
import { MenuErrorCode } from './menu.errors.js';
import { parseDailyMenu } from './unievi-html.js';

export const UNIEVI_URL = 'https://unievi.firat.edu.tr/tr';
/** Saatte bir okunur (sayfa küçük; menü genelde sabah güncellenir) */
const INTERVAL_MS = 60 * 60 * 1000;
/** Sunucu açıldıktan bu kadar sonra ilk okuma */
const FIRST_RUN_MS = 20 * 1000;

/**
 * Üniversite Evi'nin "Günün Menüsü" kutusunu okuyup yemekhane menüsüne yazar. Sahibi: Üye 5
 * Okunan yemekler öğle ve akşam öğününe aynı yazılır (Üniversite Evi tek menü yayımlar).
 * Saatte bir çalışır; panelden "Üniversite Evi'nden çek" ile hemen de çalıştırılabilir.
 * Site açılmazsa ya da kutu okunamazsa menüye dokunulmaz, neden loglanır.
 */
@Injectable()
export class MenuSyncService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(MenuSyncService.name);
  private timers: ReturnType<typeof setTimeout>[] = [];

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

  async sync(): Promise<MenuSyncResultDto> {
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
