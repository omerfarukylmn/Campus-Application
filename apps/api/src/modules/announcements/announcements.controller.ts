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
  PaginationQueryDto,
  Public,
  Roles,
} from '../../common/index.js';
import { AnnouncementsService } from './announcements.service.js';
import {
  AnnouncementAdminDto,
  AnnouncementDto,
  AnnouncementSummaryDto,
} from './dto/announcement.dto.js';
import { ListAnnouncementsQueryDto } from './dto/list-announcements-query.dto.js';
import {
  CreateStaffAnnouncementDto,
  UpdateStaffAnnouncementDto,
} from './dto/staff-announcement.dto.js';

/**
 * Yayındaki duyurular (misafir de görür) ve personelin bölüm duyuruları. Sahibi: Üye 1
 * Personel yalnızca kendi bölümüne ve yalnızca kendi yazdığı duyuruları yönetir; sabitleme ve
 * herkese duyuru yöneticide (admin/announcements).
 */
@ApiTags('announcements')
@Controller('announcements')
export class AnnouncementsController {
  constructor(private readonly announcements: AnnouncementsService) {}

  @Public()
  @Get()
  @ApiOperation({
    summary:
      'Herkese açık duyurular: önce sabitlenenler, sonra en yeniler (bölüm duyuruları hariç)',
  })
  @ApiPaginatedResponse(AnnouncementSummaryDto)
  list(@Query() query: ListAnnouncementsQueryDto): Promise<Paginated<AnnouncementSummaryDto>> {
    return this.announcements.list(query);
  }

  @Get('mine')
  @Roles(Role.STAFF)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Personel: yazdığım bölüm duyuruları (taslaklar dahil)' })
  @ApiPaginatedResponse(AnnouncementAdminDto)
  mine(
    @Query() query: PaginationQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<Paginated<AnnouncementAdminDto>> {
    return this.announcements.mine(user.id, query);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Duyuru detayı' })
  @ApiDataResponse(AnnouncementDto)
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<AnnouncementDto> {
    return this.announcements.findPublished(id);
  }

  @Post()
  @Roles(Role.STAFF)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Personel: bölüm duyurusu yaz',
    description:
      'Birim ve hedef bölüm profildeki bölümden gelir (seçilmemişse 400 ANNOUNCEMENT_NO_DEPARTMENT). ' +
      'Duyuru yalnızca o bölümün "Bölümüm" sekmesinde görünür; bildirim o bölümün öğrencilerine gider.',
  })
  @ApiDataResponse(AnnouncementAdminDto, { status: HttpStatus.CREATED })
  create(
    @Body() dto: CreateStaffAnnouncementDto,
    @CurrentUser() user: AuthUser,
  ): Promise<AnnouncementAdminDto> {
    return this.announcements.createForStaff(dto, user.id);
  }

  @Patch(':id')
  @Roles(Role.STAFF)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Personel: kendi duyurumu güncelle' })
  @ApiDataResponse(AnnouncementAdminDto)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateStaffAnnouncementDto,
    @CurrentUser() user: AuthUser,
  ): Promise<AnnouncementAdminDto> {
    return this.announcements.updateForStaff(id, dto, user.id);
  }

  @Delete(':id')
  @Roles(Role.STAFF)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Personel: kendi duyurumu yayından kaldır' })
  @ApiNoContentResponse()
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser): Promise<void> {
    return this.announcements.removeForStaff(id, user.id);
  }
}
