import { Module } from '@nestjs/common';
import { CommentsModule } from '../comments/comments.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { RolesModule } from '../roles/roles.module.js';
import { SearchModule } from '../search/search.module.js';
import { BusinessesAdminController } from './businesses-admin.controller.js';
import { BusinessesCommentTarget } from './businesses-comment-target.js';
import { BusinessesController } from './businesses.controller.js';
import { BusinessesService } from './businesses.service.js';
import { CampaignsAdminController } from './campaigns-admin.controller.js';
import { CampaignsSearchProvider } from './campaigns-search.provider.js';
import { CampaignsController } from './campaigns.controller.js';
import { CampaignRemindersJob } from './campaign-reminders.job.js';
import { CampaignsService } from './campaigns.service.js';

/**
 * campaigns modülü — Sahibi: Üye 5
 * İşletmeler, öğrenci indirim ve kampanyaları. İşletmeler ve sahipleri (BusinessesService),
 * kampanyalar ve SKS onayı (CampaignsService), arama (CAMPAIGN), işletme puanları
 * (BusinessesCommentTarget → comments, TargetType BUSINESS).
 */
@Module({
  imports: [CommentsModule, NotificationsModule, RolesModule, SearchModule],
  controllers: [
    BusinessesController,
    CampaignsController,
    BusinessesAdminController,
    CampaignsAdminController,
  ],
  providers: [
    BusinessesService,
    CampaignsService,
    CampaignRemindersJob,
    CampaignsSearchProvider,
    BusinessesCommentTarget,
  ],
  exports: [BusinessesService, CampaignsService],
})
export class CampaignsModule {}
