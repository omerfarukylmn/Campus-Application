import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiDataResponse, type AuthUser, CurrentUser, Public } from '../../common/index.js';
import { TourDto, TourSummaryDto } from './dto/tour.dto.js';
import { ToursService } from './tours.service.js';

/** Kampüs turları. Sahibi: Üye 4 */
@ApiTags('tours')
@Controller('tours')
export class ToursController {
  constructor(private readonly tours: ToursService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Yayındaki turlar (önerilenler önce)' })
  @ApiDataResponse(TourSummaryDto, { isArray: true })
  list(): Promise<TourSummaryDto[]> {
    return this.tours.list();
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Tur ve sıralı durakları (yayında değilse yalnızca admin)' })
  @ApiDataResponse(TourDto)
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer?: AuthUser,
  ): Promise<TourDto> {
    return this.tours.findOne(id, viewer);
  }
}
