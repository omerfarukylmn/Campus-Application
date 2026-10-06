import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  ApiDataResponse,
  ApiPaginatedResponse,
  type Paginated,
  Public,
} from '../../common/index.js';
import { AnnouncementsService } from './announcements.service.js';
import { AnnouncementDto, AnnouncementSummaryDto } from './dto/announcement.dto.js';
import { ListAnnouncementsQueryDto } from './dto/list-announcements-query.dto.js';

/** Yayındaki duyurular (misafir de görür). Sahibi: Üye 1 */
@ApiTags('announcements')
@Controller('announcements')
export class AnnouncementsController {
  constructor(private readonly announcements: AnnouncementsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Yayındaki duyurular: önce sabitlenenler, sonra en yeniler' })
  @ApiPaginatedResponse(AnnouncementSummaryDto)
  list(@Query() query: ListAnnouncementsQueryDto): Promise<Paginated<AnnouncementSummaryDto>> {
    return this.announcements.list(query);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Duyuru detayı' })
  @ApiDataResponse(AnnouncementDto)
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<AnnouncementDto> {
    return this.announcements.findPublished(id);
  }
}
