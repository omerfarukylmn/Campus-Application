import { Module } from '@nestjs/common';
import { MediaModule } from '../media/media.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { ReportsModule } from '../reports/reports.module.js';
import { SearchModule } from '../search/search.module.js';
import { ListingsAdminController } from './listings-admin.controller.js';
import { ListingsModerationService } from './listings-moderation.service.js';
import { ListingsSearchProvider } from './listings-search.provider.js';
import { ListingsController } from './listings.controller.js';
import { ListingsService } from './listings.service.js';

/**
 * listings modülü — Sahibi: Üye 7
 * İlanlar: ev eşyası, ev arkadaşı, kayıp eşya. Fotoğraflar media modülüyle yüklenir; şikayet ve
 * moderasyon reports modülüyle (TargetType LISTING); arama (LISTING).
 */
@Module({
  imports: [MediaModule, NotificationsModule, ReportsModule, SearchModule],
  controllers: [ListingsController, ListingsAdminController],
  providers: [ListingsService, ListingsModerationService, ListingsSearchProvider],
  exports: [ListingsService],
})
export class ListingsModule {}
