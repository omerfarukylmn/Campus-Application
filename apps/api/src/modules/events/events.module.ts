import { Module } from '@nestjs/common';
import { CommentsModule } from '../comments/comments.module.js';
import { CommunitiesModule } from '../communities/communities.module.js';
import { MediaModule } from '../media/media.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { PlacesModule } from '../places/places.module.js';
import { SearchModule } from '../search/search.module.js';
import { EventsAdminController } from './events-admin.controller.js';
import { EventsCommentTarget } from './events-comment-target.js';
import { EventsManageController } from './events-manage.controller.js';
import { EventsManageService } from './events-manage.service.js';
import { EventsReviewService } from './events-review.service.js';
import { EventsSearchProvider } from './events-search.provider.js';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';

/**
 * events modülü — Sahibi: Üye 3
 * Liste ve katılım (EventsService), yönetici işleri (EventsManageService),
 * onay ve hatırlatmalar (EventsReviewService). Yayındaki etkinliklere yorum yazılabilir
 * (EventsCommentTarget).
 */
@Module({
  imports: [
    CommentsModule,
    CommunitiesModule,
    MediaModule,
    NotificationsModule,
    PlacesModule,
    SearchModule,
  ],
  controllers: [EventsController, EventsManageController, EventsAdminController],
  providers: [
    EventsService,
    EventsManageService,
    EventsReviewService,
    EventsSearchProvider,
    EventsCommentTarget,
  ],
  exports: [EventsService],
})
export class EventsModule {}
