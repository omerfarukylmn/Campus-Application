import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { ReportTargetRegistry } from './report-targets.registry.js';
import { ReportsAdminController } from './reports-admin.controller.js';
import { ReportsController } from './reports.controller.js';
import { ReportsService } from './reports.service.js';

/**
 * reports modülü — Sahibi: Üye 6
 * Şikayetler ve moderasyon. Şikayet edilebilen her içerik türü (yorum, ilan) kendi modülünde bir
 * ReportTargetProvider yazar, bu modülü içe aktarıp ReportTargetRegistry'ye kaydeder.
 */
@Module({
  imports: [NotificationsModule],
  controllers: [ReportsController, ReportsAdminController],
  providers: [ReportTargetRegistry, ReportsService],
  exports: [ReportTargetRegistry, ReportsService],
})
export class ReportsModule {}
