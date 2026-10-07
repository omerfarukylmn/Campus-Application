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
  AdminListToursQueryDto,
  CreateTourDto,
  TourAdminDto,
  UpdateTourDto,
} from './dto/tour-admin.dto.js';
import { ToursService } from './tours.service.js';

/** Panel → Turlar. Yalnızca admin. */
@ApiTags('admin/tours')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('admin/tours')
export class ToursAdminController {
  constructor(private readonly tours: ToursService) {}

  @Get()
  @ApiOperation({ summary: 'Turlar (taslaklar dahil, duraklarıyla)' })
  @ApiPaginatedResponse(TourAdminDto)
  list(@Query() query: AdminListToursQueryDto): Promise<Paginated<TourAdminDto>> {
    return this.tours.adminList(query);
  }

  @Post()
  @ApiOperation({ summary: 'Tur ekle' })
  @ApiDataResponse(TourAdminDto, { status: 201 })
  create(@Body() dto: CreateTourDto, @CurrentUser() user: AuthUser): Promise<TourAdminDto> {
    return this.tours.create(dto, user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Turu düzenle (stops verilirse duraklar baştan yazılır)' })
  @ApiDataResponse(TourAdminDto)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTourDto,
    @CurrentUser() user: AuthUser,
  ): Promise<TourAdminDto> {
    return this.tours.update(id, dto, user.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Turu sil' })
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser): Promise<void> {
    return this.tours.remove(id, user.id);
  }
}
