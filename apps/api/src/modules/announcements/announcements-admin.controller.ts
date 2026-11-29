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
import {
  ApiDataResponse,
  ApiPaginatedResponse,
  type AuthUser,
  CurrentUser,
  type Paginated,
  Roles,
} from '../../common/index.js';
import { AnnouncementsService } from './announcements.service.js';
import { AnnouncementAdminDto } from './dto/announcement.dto.js';
import { CreateAnnouncementDto } from './dto/create-announcement.dto.js';
import { AdminListAnnouncementsQueryDto } from './dto/list-announcements-query.dto.js';
import { UpdateAnnouncementDto } from './dto/update-announcement.dto.js';

@ApiTags('admin/announcements')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('admin/announcements')
export class AnnouncementsAdminController {
  constructor(private readonly announcements: AnnouncementsService) {}

  @Get()
  @ApiOperation({ summary: 'Tüm duyurular (taslak ve zamanlanmışlar dahil)' })
  @ApiPaginatedResponse(AnnouncementAdminDto)
  list(@Query() query: AdminListAnnouncementsQueryDto): Promise<Paginated<AnnouncementAdminDto>> {
    return this.announcements.adminList(query);
  }

  @Post()
  @ApiOperation({ summary: 'Duyuru ekle' })
  @ApiDataResponse(AnnouncementAdminDto, { status: HttpStatus.CREATED })
  create(
    @Body() dto: CreateAnnouncementDto,
    @CurrentUser() user: AuthUser,
  ): Promise<AnnouncementAdminDto> {
    return this.announcements.create(dto, user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Duyuruyu güncelle' })
  @ApiDataResponse(AnnouncementAdminDto)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAnnouncementDto,
    @CurrentUser() user: AuthUser,
  ): Promise<AnnouncementAdminDto> {
    return this.announcements.update(id, dto, user.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Duyuruyu yayından kaldır' })
  @ApiNoContentResponse()
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser): Promise<void> {
    return this.announcements.remove(id, user.id);
  }
}
