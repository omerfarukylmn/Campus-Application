import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiDataResponse, Public } from '../../common/index.js';
import { SearchQueryDto } from './dto/search-query.dto.js';
import { SearchResultDto } from './dto/search-result.dto.js';
import { SearchService } from './search.service.js';

@ApiTags('search')
@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Public()
  @Get()
  @ApiOperation({
    summary: 'Etkinlik, mekan, duyuru, ilan, yurt ... hepsinde arama (Türkçe harf duyarsız)',
  })
  @ApiDataResponse(SearchResultDto)
  search(@Query() query: SearchQueryDto): Promise<SearchResultDto> {
    return this.searchService.search(query);
  }
}
