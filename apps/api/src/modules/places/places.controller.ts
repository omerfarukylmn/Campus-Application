import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiDataResponse, Public } from '../../common/index.js';
import { ListPlacesQueryDto, PlaceDto, PlaceSummaryDto } from './dto/place.dto.js';
import { PlacesService } from './places.service.js';

/** Kampüs haritası. Sahibi: Üye 4 */
@ApiTags('places')
@Controller('places')
export class PlacesController {
  constructor(private readonly places: PlacesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Haritadaki aktif noktalar (tür ve ad süzgeci)' })
  @ApiDataResponse(PlaceSummaryDto, { isArray: true })
  list(@Query() query: ListPlacesQueryDto): Promise<PlaceSummaryDto[]> {
    return this.places.list(query);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Mekan ayrıntısı (saatler, telefon, fotoğraflar, geçen turlar)' })
  @ApiDataResponse(PlaceDto)
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<PlaceDto> {
    return this.places.findOne(id);
  }
}
