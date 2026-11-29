import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@kampus/shared';
import {
  ApiDataResponse,
  ApiPaginatedResponse,
  type Paginated,
  Roles,
} from '../../common/index.js';
import { ListingAdminDto } from './dto/listing-admin.dto.js';
import { AdminListListingsQueryDto } from './dto/listing-input.dto.js';
import { ListingsModerationService } from './listings-moderation.service.js';

/**
 * Panel → İlanlar. Yönetici ve moderatör görür; kaldırma / geri alma Moderasyon uçlarıyla
 * (POST /admin/reports/LISTING/:id/hide | restore) yapılır.
 */
@ApiTags('admin/listings')
@ApiBearerAuth()
@Roles(Role.ADMIN, Role.MODERATOR)
@Controller('admin/listings')
export class ListingsAdminController {
  constructor(private readonly moderation: ListingsModerationService) {}

  @Get()
  @ApiOperation({ summary: 'İlanlar (tür, durum, arama; yeni önce)' })
  @ApiPaginatedResponse(ListingAdminDto)
  list(@Query() query: AdminListListingsQueryDto): Promise<Paginated<ListingAdminDto>> {
    return this.moderation.adminList(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'İlan' })
  @ApiDataResponse(ListingAdminDto)
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<ListingAdminDto> {
    return this.moderation.adminFindOne(id);
  }
}
