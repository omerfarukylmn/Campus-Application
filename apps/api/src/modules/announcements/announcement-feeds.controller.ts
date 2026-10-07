import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  ApiDataResponse,
  ApiPaginatedResponse,
  type AuthUser,
  CurrentUser,
  type Paginated,
  Public,
} from '../../common/index.js';
import { AnnouncementFeedsService } from './announcement-feeds.service.js';
import {
  DepartmentFeedDto,
  DepartmentFeedQueryDto,
  UniversityFeedItemDto,
  UniversityFeedQueryDto,
  WebAnnouncementDetailDto,
} from './dto/web-announcement.dto.js';

/**
 * Duyurular ekranının iki sekmesi. Sahibi: Üye 1
 * "Bölümüm": öğrencinin bölüm sitesinden; "Üniversite": panel duyuruları + www.firat.edu.tr.
 */
@ApiTags('announcements')
@Controller('announcement-feeds')
export class AnnouncementFeedsController {
  constructor(private readonly feeds: AnnouncementFeedsService) {}

  @ApiBearerAuth()
  @Get('department')
  @ApiOperation({
    summary: 'Bölümüm: profildeki bölümün web sitesindeki duyurular (en yeni 50)',
  })
  @ApiDataResponse(DepartmentFeedDto)
  department(
    @CurrentUser() user: AuthUser,
    @Query() query: DepartmentFeedQueryDto,
  ): Promise<DepartmentFeedDto> {
    return this.feeds.departmentFeed(user.id, query.refresh ?? false);
  }

  @Public()
  @Get('university')
  @ApiOperation({
    summary: 'Üniversite: panel duyuruları ve www.firat.edu.tr duyuruları, tarih sırasıyla',
  })
  @ApiPaginatedResponse(UniversityFeedItemDto)
  university(@Query() query: UniversityFeedQueryDto): Promise<Paginated<UniversityFeedItemDto>> {
    return this.feeds.universityFeed(query);
  }

  @Public()
  @Get('items/:id')
  @ApiOperation({ summary: 'Siteden okunan duyurunun ayrıntısı (metin ve ekler)' })
  @ApiDataResponse(WebAnnouncementDetailDto)
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<WebAnnouncementDetailDto> {
    return this.feeds.findWeb(id);
  }
}
