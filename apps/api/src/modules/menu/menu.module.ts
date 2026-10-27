import { Module } from '@nestjs/common';
import { CommentsModule } from '../comments/comments.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { MenuAdminController } from './menu-admin.controller.js';
import { MenuAdminService } from './menu-admin.service.js';
import { MenuCommentTarget } from './menu-comment-target.js';
import { WebPageFetcher } from '../announcements/web-page.fetcher.js';
import { MenuNotifierService } from './menu-notifier.service.js';
import { MenuSyncService } from './menu-sync.service.js';
import { MenuController } from './menu.controller.js';
import { MenuService } from './menu.service.js';

/**
 * menu modülü — Sahibi: Üye 5
 * Yemekhane menüsü, öğünler, CSV içe aktarma. Haftalık menü (MenuService), panel işleri
 * (MenuAdminService), 10:30 "bugün öğlen" bildirimi (MenuNotifierService), Üniversite Evi'nden
 * saatlik Üniversite Evi haftalık menüsü (MenuSyncService), yemek puanları (MenuCommentTarget → comments, TargetType MEAL).
 */
@Module({
  imports: [CommentsModule, NotificationsModule],
  controllers: [MenuController, MenuAdminController],
  providers: [
    MenuService,
    MenuAdminService,
    MenuNotifierService,
    MenuSyncService,
    WebPageFetcher,
    MenuCommentTarget,
  ],
  exports: [MenuService],
})
export class MenuModule {}
