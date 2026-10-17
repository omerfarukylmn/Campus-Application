import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CampaignsService } from './campaigns.service.js';

/** Hatırlatmalar 10 dakikada bir kontrol edilir */
const INTERVAL_MS = 10 * 60 * 1000;

/**
 * Kampanya hatırlatmalarını zamanında gönderen iş. Sahibi: Üye 5
 * "Hatırlat" diyenlere kampanya başlarken ve bitmesine bir gün kala bildirim gider
 * (CampaignsService.sendDueReminders). Testlerde çalışmaz.
 */
@Injectable()
export class CampaignRemindersJob implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CampaignRemindersJob.name);
  private timer?: ReturnType<typeof setInterval>;

  constructor(
    private readonly campaigns: CampaignsService,
    private readonly config: ConfigService,
  ) {}

  onModuleInit(): void {
    if (this.config.get<string>('NODE_ENV') === 'test') return;
    this.timer = setInterval(() => {
      this.campaigns
        .sendDueReminders()
        .catch((error: unknown) =>
          this.logger.error('Kampanya hatırlatmaları gönderilemedi', error),
        );
    }, INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }
}
