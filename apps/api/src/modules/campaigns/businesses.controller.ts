import { Body, Controller, Get, Param, ParseUUIDPipe, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiDataResponse, type AuthUser, CurrentUser, Public } from '../../common/index.js';
import { BusinessesService } from './businesses.service.js';
import { BusinessDto, UpdateBusinessInfoDto } from './dto/business.dto.js';

/** İşletme sayfası ve sahibinin düzenlemesi. Sahibi: Üye 5 (sabit yollar :id'den önce) */
@ApiTags('businesses')
@Controller('businesses')
export class BusinessesController {
  constructor(private readonly businesses: BusinessesService) {}

  @ApiBearerAuth()
  @Get('managed')
  @ApiOperation({ summary: 'İşletmelerim (sahibi olduğum)' })
  @ApiDataResponse(BusinessDto, { isArray: true })
  managed(@CurrentUser() viewer: AuthUser): Promise<BusinessDto[]> {
    return this.businesses.managed(viewer);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'İşletme bilgileri' })
  @ApiDataResponse(BusinessDto)
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer?: AuthUser,
  ): Promise<BusinessDto> {
    return this.businesses.findOne(id, viewer);
  }

  @ApiBearerAuth()
  @Patch(':id')
  @ApiOperation({ summary: 'İşletme bilgilerini güncelle (sahibi)' })
  @ApiDataResponse(BusinessDto)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBusinessInfoDto,
    @CurrentUser() viewer: AuthUser,
  ): Promise<BusinessDto> {
    return this.businesses.updateInfo(id, dto, viewer);
  }
}
