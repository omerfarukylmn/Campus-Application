import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  ApiDataResponse,
  ApiPaginatedResponse,
  type AuthUser,
  CurrentUser,
  type Paginated,
  PaginationQueryDto,
} from '../../common/index.js';
import { RegisterDeviceDto } from './dto/device.dto.js';
import { NotificationSettingsDto } from './dto/notification-settings.dto.js';
import { NotificationDto, UnreadCountDto } from './dto/notification.dto.js';
import { NotificationsService } from './notifications.service.js';

/** Giriş yapmış kullanıcının bildirim kutusu, tercihleri ve telefon kaydı. Sahibi: Üye 3 */
@ApiTags('notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'Bildirimlerim (yeniden eskiye, sayfalı)' })
  @ApiPaginatedResponse(NotificationDto)
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: PaginationQueryDto,
  ): Promise<Paginated<NotificationDto>> {
    return this.notifications.list(user.id, query);
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Okunmamış bildirim sayısı (anasayfadaki zil)' })
  @ApiDataResponse(UnreadCountDto)
  unreadCount(@CurrentUser() user: AuthUser): Promise<UnreadCountDto> {
    return this.notifications.unreadCount(user.id);
  }

  @Post('read-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Tümünü okundu işaretle' })
  @ApiNoContentResponse()
  markAllRead(@CurrentUser() user: AuthUser): Promise<void> {
    return this.notifications.markAllRead(user.id);
  }

  @Post(':id/read')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Bildirimi okundu işaretle' })
  @ApiNoContentResponse()
  markRead(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.notifications.markRead(user.id, id);
  }

  @Get('settings')
  @ApiOperation({ summary: 'Bildirim tercihlerim' })
  @ApiDataResponse(NotificationSettingsDto)
  settings(@CurrentUser() user: AuthUser): Promise<NotificationSettingsDto> {
    return this.notifications.settings(user.id);
  }

  @Put('settings')
  @ApiOperation({ summary: 'Bildirim tercihlerini kaydet (kapatılan türler)' })
  @ApiDataResponse(NotificationSettingsDto)
  updateSettings(
    @CurrentUser() user: AuthUser,
    @Body() dto: NotificationSettingsDto,
  ): Promise<NotificationSettingsDto> {
    return this.notifications.updateSettings(user.id, dto);
  }

  @Post('devices')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Telefonu push bildirimleri için kaydet' })
  @ApiNoContentResponse()
  registerDevice(@CurrentUser() user: AuthUser, @Body() dto: RegisterDeviceDto): Promise<void> {
    return this.notifications.registerDevice(user.id, dto);
  }

  @Delete('devices/:token')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Telefonun kaydını sil (çıkış yaparken)' })
  @ApiNoContentResponse()
  unregisterDevice(@CurrentUser() user: AuthUser, @Param('token') token: string): Promise<void> {
    return this.notifications.unregisterDevice(user.id, token);
  }
}
