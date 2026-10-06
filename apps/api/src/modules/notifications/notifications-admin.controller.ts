import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@kampus/shared';
import { ApiDataResponse, type AuthUser, CurrentUser, Roles } from '../../common/index.js';
import { BroadcastDto, BroadcastResultDto, NotificationStatsDto } from './dto/broadcast.dto.js';
import { NotificationsService } from './notifications.service.js';

/** Panelden herkese bildirim ve istatistik. Geçmiş gönderimler işlem kayıtlarında (notifications.broadcast). */
@ApiTags('admin/notifications')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('admin/notifications')
export class NotificationsAdminController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Push alabilen telefon ve son 7 gün bildirim sayısı' })
  @ApiDataResponse(NotificationStatsDto)
  stats(): Promise<NotificationStatsDto> {
    return this.notifications.stats();
  }

  @Post('broadcast')
  @ApiOperation({ summary: 'Bütün kullanıcılara sistem bildirimi gönder' })
  @ApiDataResponse(BroadcastResultDto, { status: 201 })
  broadcast(@Body() dto: BroadcastDto, @CurrentUser() user: AuthUser): Promise<BroadcastResultDto> {
    return this.notifications.adminBroadcast(dto, user.id);
  }
}
