import { Module } from '@nestjs/common';
import { LinksAdminController } from './links-admin.controller.js';
import { LinksController } from './links.controller.js';
import { LinksService } from './links.service.js';

/**
 * links modülü — Sahibi: Üye 1
 * ÖRNEK MODÜL: yeni bir modül yazarken klasör yapısını ve kalıpları buradan kopyalayın.
 */
@Module({
  controllers: [LinksController, LinksAdminController],
  providers: [LinksService],
  exports: [LinksService],
})
export class LinksModule {}
