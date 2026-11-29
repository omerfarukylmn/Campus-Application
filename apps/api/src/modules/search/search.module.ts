import { Module } from '@nestjs/common';
import { SearchRegistry } from './search-registry.service.js';
import { SearchController } from './search.controller.js';
import { SearchService } from './search.service.js';

/**
 * search modülü — Sahibi: Üye 1
 * Tüm modüllerde tek arama. Modüller kendi arama sağlayıcısını yazar (bkz. SearchProvider) ve
 * bu modülü imports'a ekleyip SearchRegistry'ye kaydeder; arama modülü diğer modülleri tanımaz.
 */
@Module({
  controllers: [SearchController],
  providers: [SearchRegistry, SearchService],
  exports: [SearchRegistry],
})
export class SearchModule {}
