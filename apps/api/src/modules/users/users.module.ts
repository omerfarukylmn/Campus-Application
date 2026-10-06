import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { RolesModule } from '../roles/roles.module.js';
import { AuditLogsAdminController, UsersAdminController } from './users-admin.controller.js';
import { UsersService } from './users.service.js';

/**
 * users modülü — Sahibi: Üye 2
 * Panelden kullanıcı yönetimi (arama, rol atama, askıya alma) ve işlem kayıtları.
 */
@Module({
  imports: [AuthModule, RolesModule],
  controllers: [UsersAdminController, AuditLogsAdminController],
  providers: [UsersService],
})
export class UsersModule {}
