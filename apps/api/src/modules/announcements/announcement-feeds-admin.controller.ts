import { Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@kampus/shared';
import { ApiDataResponse, Roles } from '../../common/index.js';
import { AnnouncementFeedsService } from './announcement-feeds.service.js';
import { AnnouncementFeedAdminDto } from './dto/web-announcement.dto.js';

/** Panel: duyuruları okunan siteler, son okuma durumu ve "Şimdi oku". Sahibi: Üye 1 */
@ApiTags('admin/announcements')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('admin/announcement-feeds')
export class AnnouncementFeedsAdminController {
  constructor(private readonly feeds: AnnouncementFeedsService) {}

  @Get()
  @ApiOperation({ summary: 'Okunan siteler (ana site + öğrencilerin açtığı bölüm siteleri)' })
  @ApiDataResponse(AnnouncementFeedAdminDto, { isArray: true })
  list(): Promise<AnnouncementFeedAdminDto[]> {
    return this.feeds.adminList();
  }

  @Post(':key/sync')
  @ApiOperation({ summary: 'Siteyi hemen oku' })
  @ApiDataResponse(AnnouncementFeedAdminDto)
  sync(@Param('key') key: string): Promise<AnnouncementFeedAdminDto> {
    return this.feeds.adminSync(key);
  }
}
