import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { DepartmentsAdminController } from './departments-admin.controller.js';
import { DepartmentsService } from './departments.service.js';
import { MediaModule } from '../media/media.module.js';
import { ProfileController } from './profile.controller.js';
import { ProfileService } from './profile.service.js';

/**
 * profile modülü — Sahibi: Üye 2
 * Profil, bölüm listesi, ilgi alanları, hesap silme. Avatar ve kapak fotoğrafı media modülüyle yüklenir.
 */
@Module({
  imports: [AuthModule, MediaModule],
  controllers: [ProfileController, DepartmentsAdminController],
  providers: [ProfileService, DepartmentsService],
  exports: [ProfileService],
})
export class ProfileModule {}
