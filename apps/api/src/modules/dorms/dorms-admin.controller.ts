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
import { ApiBearerAuth, ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@kampus/shared';
import {
  ApiDataResponse,
  ApiPaginatedResponse,
  type AuthUser,
  CurrentUser,
  type Paginated,
  Roles,
} from '../../common/index.js';
import { DormsAdminService } from './dorms-admin.service.js';
import { DormsService } from './dorms.service.js';
import { DormAdminDto, DormRevisionDto } from './dto/dorm-admin.dto.js';
import {
  AdminListDormsQueryDto,
  AdminListRevisionsQueryDto,
  CreateDormDto,
  RejectDormRevisionDto,
  SetDormManagersDto,
  UpdateDormDto,
  UpdateKykTariffDto,
} from './dto/dorm-input.dto.js';
import { KykTariffDto } from './dto/dorm.dto.js';

/** Panel → Yurtlar. Yurtları, yetkilileri ve KYK tarifesini yalnızca yönetici değiştirir. Sahibi: Üye 6 */
@ApiTags('admin/dorms')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('admin/dorms')
export class DormsAdminController {
  constructor(
    private readonly admin: DormsAdminService,
    private readonly dorms: DormsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Yurtlar' })
  @ApiPaginatedResponse(DormAdminDto)
  list(@Query() query: AdminListDormsQueryDto): Promise<Paginated<DormAdminDto>> {
    return this.admin.list(query);
  }

  @Get('kyk-tariff')
  @ApiOperation({ summary: 'KYK ücret tarifesi (girilmediyse data boş)' })
  @ApiDataResponse(KykTariffDto)
  tariff(): Promise<KykTariffDto | null> {
    return this.dorms.tariff();
  }

  @Put('kyk-tariff')
  @ApiOperation({ summary: 'KYK ücret tarifesini güncelle (Tip 1–6)' })
  @ApiDataResponse(KykTariffDto)
  updateTariff(
    @Body() dto: UpdateKykTariffDto,
    @CurrentUser() user: AuthUser,
  ): Promise<KykTariffDto> {
    return this.admin.updateTariff(dto, user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Yurt' })
  @ApiDataResponse(DormAdminDto)
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<DormAdminDto> {
    return this.admin.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Yurt ekle' })
  @ApiDataResponse(DormAdminDto, { status: 201 })
  create(@Body() dto: CreateDormDto, @CurrentUser() user: AuthUser): Promise<DormAdminDto> {
    return this.admin.create(dto, user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Yurdu düzenle (odalar gönderilirse tamamı yenilenir)' })
  @ApiDataResponse(DormAdminDto)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDormDto,
    @CurrentUser() user: AuthUser,
  ): Promise<DormAdminDto> {
    return this.admin.update(id, dto, user.id);
  }

  @Put(':id/managers')
  @ApiOperation({ summary: 'Yetkilileri ata (görev; yeni yetkiliye bildirim ve e-posta gider)' })
  @ApiDataResponse(DormAdminDto)
  setManagers(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetDormManagersDto,
    @CurrentUser() user: AuthUser,
  ): Promise<DormAdminDto> {
    return this.admin.setManagers(id, dto.userIds, user.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Yurdu sil' })
  @ApiNoContentResponse()
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser): Promise<void> {
    return this.admin.remove(id, user.id);
  }
}

/** Onay kuyruğu → Yurt güncellemeleri. Yönetici ve moderatör onaylar/reddeder. */
@ApiTags('admin/dorms')
@ApiBearerAuth()
@Roles(Role.ADMIN, Role.MODERATOR)
@Controller('admin/dorm-revisions')
export class DormRevisionsAdminController {
  constructor(private readonly admin: DormsAdminService) {}

  @Get()
  @ApiOperation({ summary: 'Güncelleme talepleri (status=PENDING: en eski önce)' })
  @ApiPaginatedResponse(DormRevisionDto)
  list(@Query() query: AdminListRevisionsQueryDto): Promise<Paginated<DormRevisionDto>> {
    return this.admin.revisions(query);
  }

  @Post(':id/approve')
  @ApiOperation({ summary: 'Onayla (bilgiler yurda uygulanır, yetkiliye bildirim gider)' })
  @ApiDataResponse(DormRevisionDto, { status: 201 })
  approve(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ): Promise<DormRevisionDto> {
    return this.admin.approve(id, user.id);
  }

  @Post(':id/reject')
  @ApiOperation({ summary: 'Reddet (gerekçe yetkiliye gider)' })
  @ApiDataResponse(DormRevisionDto, { status: 201 })
  reject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectDormRevisionDto,
    @CurrentUser() user: AuthUser,
  ): Promise<DormRevisionDto> {
    return this.admin.reject(id, dto.reason, user.id);
  }
}
