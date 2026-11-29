import { Module } from '@nestjs/common';
import { NotificationsAdminController } from './notifications-admin.controller.js';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsService } from './notifications.service.js';
import { PushService } from './push.service.js';

/**
 * notifications modülü — Sahibi: Üye 3
 * Bildirim kutusu, bildirim tercihleri, telefon (Expo push) kaydı ve gönderimi.
 * Bildirim göndermek isteyen modül bu modülü imports'a ekler ve NotificationsService.notify() çağırır.
 */
@Module({
  controllers: [NotificationsController, NotificationsAdminController],
  providers: [NotificationsService, PushService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
