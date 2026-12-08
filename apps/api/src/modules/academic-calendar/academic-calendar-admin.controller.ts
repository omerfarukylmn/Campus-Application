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
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@kampus/shared';
import { ApiDataResponse, type AuthUser, CurrentUser, Roles } from '../../common/index.js';
import { AcademicCalendarService } from './academic-calendar.service.js';
import {
  AcademicCalendarQueryDto,
  CreateAcademicEventDto,
  UpdateAcademicEventDto,
} from './dto/academic-event-input.dto.js';
import { AcademicCalendarDto, AcademicEventDto } from './dto/academic-event.dto.js';

/** Akademik takvimi düzenleme (panel ve telefondaki yönetim ekranı). Yalnızca yönetici. */
@ApiTags('admin/academic-calendar')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('admin/academic-calendar')
export class AcademicCalendarAdminController {
  constructor(private readonly calendar: AcademicCalendarService) {}

  @Get()
  @ApiOperation({ summary: 'Bir yılın bütün kayıtları' })
  @ApiDataResponse(AcademicCalendarDto)
  find(@Query() query: AcademicCalendarQueryDto): Promise<AcademicCalendarDto> {
    return this.calendar.calendar(query.year);
  }

  @Post()
  @ApiOperation({ summary: 'Takvime kayıt ekle' })
  @ApiDataResponse(AcademicEventDto, { status: HttpStatus.CREATED })
  create(
    @Body() dto: CreateAcademicEventDto,
    @CurrentUser() user: AuthUser,
  ): Promise<AcademicEventDto> {
    return this.calendar.create(dto, user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Takvim kaydını güncelle' })
  @ApiDataResponse(AcademicEventDto)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAcademicEventDto,
    @CurrentUser() user: AuthUser,
  ): Promise<AcademicEventDto> {
    return this.calendar.update(id, dto, user.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Takvim kaydını sil' })
  @ApiNoContentResponse()
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser): Promise<void> {
    return this.calendar.remove(id, user.id);
  }
}
