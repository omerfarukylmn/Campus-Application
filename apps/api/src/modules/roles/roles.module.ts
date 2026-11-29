import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { DutyNotifier } from './duty-notifier.service.js';
import { RolesService } from './roles.service.js';

/**
 * roles modülü — Sahibi: Üye 2
 * Rol atama (admin ekranı users modülünde) ve rol/görev verilince haber verme (DutyNotifier).
 * Topluluk, işletme ve yurt yöneticiliği rol değil görevdir; ilgili modül atamadan sonra
 * DutyNotifier.dutyGranted() çağırır.
 */
@Module({
  imports: [NotificationsModule],
  providers: [RolesService, DutyNotifier],
  exports: [RolesService, DutyNotifier],
})
export class RolesModule {}
