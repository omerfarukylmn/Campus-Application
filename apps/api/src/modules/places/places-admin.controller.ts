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
import {
  AdminListPlacesQueryDto,
  CreatePlaceDto,
  PlaceAdminDto,
  UpdatePlaceDto,
} from './dto/place-admin.dto.js';
import { PlacesService } from './places.service.js';

/** Panel → Harita noktaları. Yalnızca admin. */
@ApiTags('admin/places')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('admin/places')
export class PlacesAdminController {
  constructor(private readonly places: PlacesService) {}

  @Get()
  @ApiOperation({ summary: 'Harita noktaları (pasifler dahil)' })
  @ApiPaginatedResponse(PlaceAdminDto)
  list(@Query() query: AdminListPlacesQueryDto): Promise<Paginated<PlaceAdminDto>> {
    return this.places.adminList(query);
  }

  @Post()
  @ApiOperation({ summary: 'Nokta ekle' })
  @ApiDataResponse(PlaceAdminDto, { status: 201 })
  create(@Body() dto: CreatePlaceDto, @CurrentUser() user: AuthUser): Promise<PlaceAdminDto> {
    return this.places.create(dto, user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Noktayı düzenle (konum, saatler, pasife alma)' })
  @ApiDataResponse(PlaceAdminDto)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePlaceDto,
    @CurrentUser() user: AuthUser,
  ): Promise<PlaceAdminDto> {
    return this.places.update(id, dto, user.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Noktayı sil (bir turun durağı değilse)' })
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser): Promise<void> {
    return this.places.remove(id, user.id);
  }
}
