import { Module } from '@nestjs/common';
import { RolesService } from './roles.service.js';

/**
 * roles modülü — Sahibi: Üye 2
 * Rol atama yardımcıları. Admin ekranı users modülünde; topluluk yöneticisi ataması communities modülünden
 * RolesService.grant/revoke ile yapılır.
 */
@Module({
  providers: [RolesService],
  exports: [RolesService],
})
export class RolesModule {}
