import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { AcademicCalendarAdminController } from './academic-calendar-admin.controller.js';
import { AcademicCalendarController } from './academic-calendar.controller.js';
import { AcademicCalendarService } from './academic-calendar.service.js';
import { AcademicRemindersJob } from './academic-reminders.job.js';

/**
 * academic-calendar modülü — Sahibi: Üye 1
 * Akademik takvim: herkese açık liste, yönetici düzenlemesi ve bir gün önceki hatırlatmalar.
 * Hesaplamalar (hafta, ilerleme, sayaçlar) packages/shared → academic-calendar.ts'te.
 */
@Module({
  imports: [NotificationsModule],
  controllers: [AcademicCalendarController, AcademicCalendarAdminController],
  providers: [AcademicCalendarService, AcademicRemindersJob],
  exports: [AcademicCalendarService],
})
export class AcademicCalendarModule {}
