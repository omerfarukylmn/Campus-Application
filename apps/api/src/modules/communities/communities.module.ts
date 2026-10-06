import { Module } from '@nestjs/common';
import { RolesModule } from '../roles/roles.module.js';
import { SearchModule } from '../search/search.module.js';
import { CommunitiesAdminController } from './communities-admin.controller.js';
import { CommunitiesSearchProvider } from './communities-search.provider.js';
import { CommunitiesController } from './communities.controller.js';
import { CommunitiesService } from './communities.service.js';

/**
 * communities modülü — Sahibi: Üye 3
 * Topluluklar, takip, yöneticiler (panelden atanır). events modülü yönetici kontrolü için
 * CommunitiesService'i kullanır.
 */
@Module({
  imports: [RolesModule, SearchModule],
  controllers: [CommunitiesController, CommunitiesAdminController],
  providers: [CommunitiesService, CommunitiesSearchProvider],
  exports: [CommunitiesService],
})
export class CommunitiesModule {}
