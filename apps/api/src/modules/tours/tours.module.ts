import { Module } from '@nestjs/common';
import { CommentsModule } from '../comments/comments.module.js';
import { SearchModule } from '../search/search.module.js';
import { ToursAdminController } from './tours-admin.controller.js';
import { ToursCommentTarget } from './tours-comment-target.js';
import { ToursSearchProvider } from './tours-search.provider.js';
import { ToursController } from './tours.controller.js';
import { ToursService } from './tours.service.js';

/**
 * tours modülü — Sahibi: Üye 4
 * Kampüs turları: sıralı duraklar harita noktalarıdır (places). Mesafe ve süre duraklardan
 * hesaplanır. Turlar aramada (TOUR) çıkar ve yorumlanır (comments → TOUR).
 */
@Module({
  imports: [CommentsModule, SearchModule],
  controllers: [ToursController, ToursAdminController],
  providers: [ToursService, ToursSearchProvider, ToursCommentTarget],
  exports: [ToursService],
})
export class ToursModule {}
