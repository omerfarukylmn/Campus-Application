import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@kampus/shared';
import {
  ApiDataResponse,
  ApiPaginatedResponse,
  type AuthUser,
  CurrentUser,
  type Paginated,
  Roles,
} from '../../common/index.js';
import { EventAdminDto } from './dto/event-admin.dto.js';
import { ReasonDto } from './dto/event-input.dto.js';
import { AdminListEventsQueryDto } from './dto/list-events-query.dto.js';
import { EventsReviewService } from './events-review.service.js';

/** Onay kuyruğu (SKS). Admin ve moderatör onaylar/reddeder. */
@ApiTags('admin/events')
@ApiBearerAuth()
@Roles(Role.ADMIN, Role.MODERATOR)
@Controller('admin/events')
export class EventsAdminController {
  constructor(private readonly review: EventsReviewService) {}

  @Get()
  @ApiOperation({ summary: 'Etkinlikler (status=PENDING: onay kuyruğu)' })
  @ApiPaginatedResponse(EventAdminDto)
  list(@Query() query: AdminListEventsQueryDto): Promise<Paginated<EventAdminDto>> {
    return this.review.adminList(query);
  }

  @Post(':id/approve')
  @ApiOperation({ summary: 'Onayla (yayına alır, takipçilere bildirim gider)' })
  @ApiDataResponse(EventAdminDto, { status: 201 })
  approve(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ): Promise<EventAdminDto> {
    return this.review.approve(id, user.id);
  }

  @Post(':id/reject')
  @ApiOperation({ summary: 'Gerekçeyle reddet' })
  @ApiDataResponse(EventAdminDto, { status: 201 })
  reject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReasonDto,
    @CurrentUser() user: AuthUser,
  ): Promise<EventAdminDto> {
    return this.review.reject(id, dto.reason, user.id);
  }
}
