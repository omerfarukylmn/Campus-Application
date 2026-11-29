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
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@kampus/shared';
import {
  ApiDataResponse,
  ApiPaginatedResponse,
  type AuthUser,
  CurrentUser,
  type Paginated,
  Roles,
} from '../../common/index.js';
import { BusinessesService } from './businesses.service.js';
import {
  AdminListBusinessesQueryDto,
  BusinessAdminDto,
  CreateBusinessDto,
  SetBusinessOwnersDto,
  UpdateBusinessDto,
} from './dto/business-admin.dto.js';

/** Panel → İşletmeler ve kampanyalar → İşletmeler. Yalnızca admin. */
@ApiTags('admin/businesses')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('admin/businesses')
export class BusinessesAdminController {
  constructor(private readonly businesses: BusinessesService) {}

  @Get()
  @ApiOperation({ summary: 'İşletmeler' })
  @ApiPaginatedResponse(BusinessAdminDto)
  list(@Query() query: AdminListBusinessesQueryDto): Promise<Paginated<BusinessAdminDto>> {
    return this.businesses.adminList(query);
  }

  @Post()
  @ApiOperation({ summary: 'İşletme ekle' })
  @ApiDataResponse(BusinessAdminDto, { status: 201 })
  create(@Body() dto: CreateBusinessDto, @CurrentUser() user: AuthUser): Promise<BusinessAdminDto> {
    return this.businesses.create(dto, user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'İşletmeyi düzenle (pasife alınca kampanyaları görünmez)' })
  @ApiDataResponse(BusinessAdminDto)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBusinessDto,
    @CurrentUser() user: AuthUser,
  ): Promise<BusinessAdminDto> {
    return this.businesses.update(id, dto, user.id);
  }

  @Put(':id/owners')
  @ApiOperation({ summary: 'Sahipleri ata (BUSINESS rolü verilir/geri alınır)' })
  @ApiDataResponse(BusinessAdminDto)
  setOwners(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetBusinessOwnersDto,
    @CurrentUser() user: AuthUser,
  ): Promise<BusinessAdminDto> {
    return this.businesses.setOwners(id, dto.userIds, user.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'İşletmeyi sil (yayında kampanyası yoksa)' })
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser): Promise<void> {
    return this.businesses.remove(id, user.id);
  }
}
