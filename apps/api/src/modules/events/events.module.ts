import { Module } from '@nestjs/common';
import { CommunitiesModule } from '../communities/communities.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { SearchModule } from '../search/search.module.js';
import { EventsAdminController } from './events-admin.controller.js';
import { EventsManageController } from './events-manage.controller.js';
import { EventsManageService } from './events-manage.service.js';
import { EventsReviewService } from './events-review.service.js';
import { EventsSearchProvider } from './events-search.provider.js';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';

/**
 * events modülü — Sahibi: Üye 3
 * Liste ve katılım (EventsService), yönetici işleri (EventsManageService),
 * onay ve hatırlatmalar (EventsReviewService).
 */
@Module({
  imports: [CommunitiesModule, NotificationsModule, SearchModule],
  controllers: [EventsController, EventsManageController, EventsAdminController],
  providers: [EventsService, EventsManageService, EventsReviewService, EventsSearchProvider],
  exports: [EventsService],
})
export class EventsModule {}
