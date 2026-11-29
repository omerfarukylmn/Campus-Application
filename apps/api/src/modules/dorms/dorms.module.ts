import { Module } from '@nestjs/common';
import { CommentsModule } from '../comments/comments.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { RolesModule } from '../roles/roles.module.js';
import { SearchModule } from '../search/search.module.js';
import { DormRevisionsAdminController, DormsAdminController } from './dorms-admin.controller.js';
import { DormsAdminService } from './dorms-admin.service.js';
import { DormsCommentTarget } from './dorms-comment-target.js';
import { DormsSearchProvider } from './dorms-search.provider.js';
import { DormsController } from './dorms.controller.js';
import { DormsService } from './dorms.service.js';

/**
 * dorms modülü — Sahibi: Üye 6
 * KYK ve özel yurtlar: liste ve detay (fiyat, oda tipleri, imkânlar), kaydetme, KYK ücret tarifesi,
 * yurt yetkilisinin onaya giden güncellemeleri (DormRevision), arama (DORM) ve puan/yorum
 * (DormsCommentTarget → comments, TargetType DORM).
 */
@Module({
  imports: [CommentsModule, NotificationsModule, RolesModule, SearchModule],
  controllers: [DormsController, DormsAdminController, DormRevisionsAdminController],
  providers: [DormsService, DormsAdminService, DormsSearchProvider, DormsCommentTarget],
  exports: [DormsService],
})
export class DormsModule {}
