import { Controller, Delete, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  ApiDataResponse,
  ApiPaginatedResponse,
  type AuthUser,
  CurrentUser,
  type Paginated,
  Public,
} from '../../common/index.js';
import { AttendanceDto, EventDto, EventSummaryDto, ManagedEventDto } from './dto/event.dto.js';
import {
  JoinedEventsQueryDto,
  ListEventsQueryDto,
  ManagedEventsQueryDto,
} from './dto/list-events-query.dto.js';
import { EventsManageService } from './events-manage.service.js';
import { EventsService } from './events.service.js';

/**
 * Etkinlik listesi, detay ve katılım. Sahibi: Üye 3
 * Sabit yollar (joined, managed) :id'den önce tanımlıdır.
 */
@ApiTags('events')
@Controller('events')
export class EventsController {
  constructor(
    private readonly events: EventsService,
    private readonly manage: EventsManageService,
  ) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Yayındaki etkinlikler (kategori, tarih aralığı, topluluk süzgeci)' })
  @ApiPaginatedResponse(EventSummaryDto)
  list(
    @Query() query: ListEventsQueryDto,
    @CurrentUser() viewer?: AuthUser,
  ): Promise<Paginated<EventSummaryDto>> {
    return this.events.list(query, viewer);
  }

  @ApiBearerAuth()
  @Get('joined')
  @ApiOperation({ summary: 'Katıldığım etkinlikler' })
  @ApiPaginatedResponse(EventSummaryDto)
  joined(
    @Query() query: JoinedEventsQueryDto,
    @CurrentUser() viewer: AuthUser,
  ): Promise<Paginated<EventSummaryDto>> {
    return this.events.joined(query, viewer);
  }

  @ApiBearerAuth()
  @Get('managed')
  @ApiOperation({ summary: 'Topluluğumun bütün etkinlikleri (taslak, onayda, reddedilen dahil)' })
  @ApiPaginatedResponse(ManagedEventDto)
  managed(
    @Query() query: ManagedEventsQueryDto,
    @CurrentUser() viewer: AuthUser,
  ): Promise<Paginated<ManagedEventDto>> {
    return this.manage.managed(query, viewer);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Etkinlik detayı' })
  @ApiDataResponse(EventDto)
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer?: AuthUser,
  ): Promise<EventDto> {
    return this.events.findOne(id, viewer);
  }

  @ApiBearerAuth()
  @Post(':id/attend')
  @ApiOperation({ summary: 'Etkinliğe katıl' })
  @ApiDataResponse(AttendanceDto, { status: 201 })
  attend(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer: AuthUser,
  ): Promise<AttendanceDto> {
    return this.events.attend(id, viewer.id);
  }

  @ApiBearerAuth()
  @Delete(':id/attend')
  @ApiOperation({ summary: 'Katılımı geri al' })
  @ApiDataResponse(AttendanceDto)
  leave(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer: AuthUser,
  ): Promise<AttendanceDto> {
    return this.events.leave(id, viewer.id);
  }
}
