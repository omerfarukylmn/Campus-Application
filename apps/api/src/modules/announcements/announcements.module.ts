import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { SearchModule } from '../search/search.module.js';
import { AnnouncementsAdminController } from './announcements-admin.controller.js';
import { AnnouncementsSearchProvider } from './announcements-search.provider.js';
import { AnnouncementsController } from './announcements.controller.js';
import { AnnouncementsService } from './announcements.service.js';

/**
 * announcements modülü — Sahibi: Üye 1
 * Duyurular: panelden yayımlama, zamanlama, sabitleme; yayına girince bildirim; aramaya katılır.
 */
@Module({
  imports: [NotificationsModule, SearchModule],
  controllers: [AnnouncementsController, AnnouncementsAdminController],
  providers: [AnnouncementsService, AnnouncementsSearchProvider],
  exports: [AnnouncementsService],
})
export class AnnouncementsModule {}
