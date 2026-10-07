import { Module } from '@nestjs/common';
import { CommentsModule } from '../comments/comments.module.js';
import { SearchModule } from '../search/search.module.js';
import { PlacesAdminController } from './places-admin.controller.js';
import { PlacesCommentTarget } from './places-comment-target.js';
import { PlacesSearchProvider } from './places-search.provider.js';
import { PlacesController } from './places.controller.js';
import { PlacesService } from './places.service.js';

/**
 * places modülü — Sahibi: Üye 4
 * Harita noktaları ve katmanları. Konum enlem/boylam olarak saklanır; mesafe ve yürüme süresi
 * packages/shared → distanceMeters ile hesaplanır. Noktalar aramada (PLACE) çıkar ve yorumlanır
 * (comments → PLACE). Turlar (tours modülü) bu noktaları durak olarak kullanır.
 */
@Module({
  imports: [CommentsModule, SearchModule],
  controllers: [PlacesController, PlacesAdminController],
  providers: [PlacesService, PlacesSearchProvider, PlacesCommentTarget],
  exports: [PlacesService],
})
export class PlacesModule {}
