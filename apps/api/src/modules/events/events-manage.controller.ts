import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import {
  ApiDataResponse,
  ApiPaginatedResponse,
  type AuthUser,
  CurrentUser,
  type Paginated,
} from '../../common/index.js';
import { AttendeeDto } from './dto/attendee.dto.js';
import { CheckInDto, CreateEventDto, ReasonDto, UpdateEventDto } from './dto/event-input.dto.js';
import { EventDto } from './dto/event.dto.js';
import { AttendeesQueryDto } from './dto/list-events-query.dto.js';
import { requestOrigin } from '../media/request-origin.js';
import { EventsManageService } from './events-manage.service.js';

/** Topluluk yöneticisinin etkinlik işleri (yetki: topluluğun yöneticisi veya admin). Sahibi: Üye 3 */
@ApiTags('events')
@ApiBearerAuth()
@Controller('events')
export class EventsManageController {
  constructor(private readonly manage: EventsManageService) {}

  @Post()
  @ApiOperation({ summary: 'Etkinlik oluştur (taslak; submit: true ile onaya gönder)' })
  @ApiDataResponse(EventDto, { status: HttpStatus.CREATED })
  create(
    @Body() dto: CreateEventDto,
    @CurrentUser() viewer: AuthUser,
    @Req() req: Request,
  ): Promise<EventDto> {
    return this.manage.create(dto, viewer, requestOrigin(req));
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Taslak veya reddedilen etkinliği düzenle' })
  @ApiDataResponse(EventDto)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEventDto,
    @CurrentUser() viewer: AuthUser,
    @Req() req: Request,
  ): Promise<EventDto> {
    return this.manage.update(id, dto, viewer, requestOrigin(req));
  }

  @Post(':id/submit')
  @ApiOperation({ summary: 'Onaya gönder' })
  @ApiDataResponse(EventDto, { status: 201 })
  submit(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer: AuthUser,
  ): Promise<EventDto> {
    return this.manage.submit(id, viewer);
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Yayındaki etkinliği iptal et (katılanlara bildirim gider)' })
  @ApiDataResponse(EventDto, { status: 201 })
  cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReasonDto,
    @CurrentUser() viewer: AuthUser,
  ): Promise<EventDto> {
    return this.manage.cancel(id, dto.reason, viewer);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Yayında olmayan etkinliği sil' })
  @ApiNoContentResponse()
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() viewer: AuthUser): Promise<void> {
    return this.manage.remove(id, viewer);
  }

  @Get(':id/attendees')
  @ApiOperation({ summary: 'Katılımcı listesi' })
  @ApiPaginatedResponse(AttendeeDto)
  attendees(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: AttendeesQueryDto,
    @CurrentUser() viewer: AuthUser,
  ): Promise<Paginated<AttendeeDto>> {
    return this.manage.attendees(id, query, viewer);
  }

  @Put(':id/attendees/:userId/check-in')
  @ApiOperation({ summary: 'Yoklama: geldi / gelmedi' })
  @ApiDataResponse(AttendeeDto)
  checkIn(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: CheckInDto,
    @CurrentUser() viewer: AuthUser,
  ): Promise<AttendeeDto> {
    return this.manage.checkIn(id, userId, dto.checkedIn, viewer);
  }
}
