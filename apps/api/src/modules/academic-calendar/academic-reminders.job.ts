import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AcademicCalendarService } from './academic-calendar.service.js';

/** Hatırlatmalar 10 dakikada bir kontrol edilir */
const INTERVAL_MS = 10 * 60 * 1000;

/**
 * Akademik takvim hatırlatmalarını zamanında gönderen iş. Sahibi: Üye 1
 * Final, bütünleme, ders kaydı gibi tarihlerden bir gün önce 10:00'da (İstanbul) bildirim gider
 * (AcademicCalendarService.sendDueReminders). Testlerde çalışmaz.
 */
@Injectable()
export class AcademicRemindersJob implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AcademicRemindersJob.name);
  private timer?: ReturnType<typeof setInterval>;

  constructor(
    private readonly calendar: AcademicCalendarService,
    private readonly config: ConfigService,
  ) {}

  onModuleInit(): void {
    if (this.config.get<string>('NODE_ENV') === 'test') return;
    this.timer = setInterval(() => {
      this.calendar
        .sendDueReminders()
        .catch((error: unknown) =>
          this.logger.error('Akademik takvim hatırlatmaları gönderilemedi', error),
        );
    }, INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }
}
