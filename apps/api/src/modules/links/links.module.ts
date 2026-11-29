import { Module } from '@nestjs/common';
import { SearchModule } from '../search/search.module.js';
import { LinksAdminController } from './links-admin.controller.js';
import { LinksSearchProvider } from './links-search.provider.js';
import { LinksController } from './links.controller.js';
import { LinksService } from './links.service.js';

/**
 * links modülü — Sahibi: Üye 1
 * ÖRNEK MODÜL: yeni bir modül yazarken klasör yapısını ve kalıpları buradan kopyalayın.
 * Aramaya katılmak için: SearchModule'ü içe aktar + <modul>-search.provider.ts (bkz. LinksSearchProvider).
 */
@Module({
  imports: [SearchModule],
  controllers: [LinksController, LinksAdminController],
  providers: [LinksService, LinksSearchProvider],
  exports: [LinksService],
})
export class LinksModule {}
