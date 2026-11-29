import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { RolesModule } from '../roles/roles.module.js';
import { AuditLogsAdminController, UsersAdminController } from './users-admin.controller.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

/**
 * users modülü — Sahibi: Üye 2
 * Panelden kullanıcı yönetimi (arama, rol atama, askıya alma), işlem kayıtları ve uygulamadaki
 * kullanıcı profil sayfası (GET /users/:id).
 */
@Module({
  imports: [AuthModule, RolesModule],
  controllers: [UsersController, UsersAdminController, AuditLogsAdminController],
  providers: [UsersService],
})
export class UsersModule {}
