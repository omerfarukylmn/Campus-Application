import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { SearchModule } from '../search/search.module.js';
import { AnnouncementFeedsAdminController } from './announcement-feeds-admin.controller.js';
import { AnnouncementFeedsController } from './announcement-feeds.controller.js';
import { AnnouncementFeedsService } from './announcement-feeds.service.js';
import { AnnouncementsAdminController } from './announcements-admin.controller.js';
import { AnnouncementsSearchProvider } from './announcements-search.provider.js';
import { AnnouncementsController } from './announcements.controller.js';
import { AnnouncementsService } from './announcements.service.js';
import { WebPageFetcher } from './web-page.fetcher.js';

/**
 * announcements modülü — Sahibi: Üye 1
 * Duyurular: panelden yayımlama, zamanlama, sabitleme; yayına girince bildirim; aramaya katılır.
 * Bölüm ve üniversite sitelerindeki duyurular okunur (announcement-feeds): "Bölümüm" ve "Üniversite" sekmeleri.
 */
@Module({
  imports: [NotificationsModule, SearchModule],
  controllers: [
    AnnouncementsController,
    AnnouncementsAdminController,
    AnnouncementFeedsController,
    AnnouncementFeedsAdminController,
  ],
  providers: [
    AnnouncementsService,
    AnnouncementsSearchProvider,
    AnnouncementFeedsService,
    WebPageFetcher,
  ],
  exports: [AnnouncementsService],
})
export class AnnouncementsModule {}
