import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiDataResponse, Public } from '../../common/index.js';
import { LinkDto } from './dto/link.dto.js';
import { LinksService } from './links.service.js';

/** ÖRNEK CONTROLLER (herkese açık): ince katman, yalnızca servisi çağırır. */
@ApiTags('links')
@Controller('links')
export class LinksController {
  constructor(private readonly links: LinksService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Anasayfadaki aktif önemli linkler' })
  @ApiDataResponse(LinkDto, { isArray: true })
  findActive(): Promise<LinkDto[]> {
    return this.links.findActive();
  }
}
