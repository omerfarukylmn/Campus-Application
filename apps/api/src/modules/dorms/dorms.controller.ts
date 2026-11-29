import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  ApiDataResponse,
  ApiPaginatedResponse,
  type AuthUser,
  CurrentUser,
  type Paginated,
  Public,
} from '../../common/index.js';
import { DormsService } from './dorms.service.js';
import { DormManageDto, DormRevisionDto, ManagedDormDto } from './dto/dorm-admin.dto.js';
import { SubmitDormRevisionDto } from './dto/dorm-input.dto.js';
import { DormDto, DormSavedDto, DormSummaryDto, ListDormsQueryDto } from './dto/dorm.dto.js';

/** Yurtlar: liste, detay, kaydetme ve yurt yetkilisinin güncellemesi. Sahibi: Üye 6 (sabit yollar :id'den önce) */
@ApiTags('dorms')
@Controller('dorms')
export class DormsController {
  constructor(private readonly dorms: DormsService) {}

  @Public()
  @Get()
  @ApiOperation({
    summary: 'Yurtlar (tür, cinsiyet, fiyat aralığı, kaydettiklerim; kampüse yakın önce)',
  })
  @ApiPaginatedResponse(DormSummaryDto)
  list(
    @Query() query: ListDormsQueryDto,
    @CurrentUser() viewer?: AuthUser,
  ): Promise<Paginated<DormSummaryDto>> {
    return this.dorms.list(query, viewer);
  }

  @ApiBearerAuth()
  @Get('managed')
  @ApiOperation({ summary: 'Yurtlarım (yetkilisi olduğum)' })
  @ApiDataResponse(ManagedDormDto, { isArray: true })
  managed(@CurrentUser() viewer: AuthUser): Promise<ManagedDormDto[]> {
    return this.dorms.managed(viewer);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Yurt ayrıntısı (odalar, fiyatlar, KYK tarifesi, imkânlar)' })
  @ApiDataResponse(DormDto)
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer?: AuthUser,
  ): Promise<DormDto> {
    return this.dorms.findOne(id, viewer);
  }

  @ApiBearerAuth()
  @Post(':id/save')
  @ApiOperation({ summary: 'Yurdu kaydet' })
  @ApiDataResponse(DormSavedDto, { status: 201 })
  save(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer: AuthUser,
  ): Promise<DormSavedDto> {
    return this.dorms.setSaved(id, true, viewer);
  }

  @ApiBearerAuth()
  @Delete(':id/save')
  @ApiOperation({ summary: 'Kaydı kaldır' })
  @ApiDataResponse(DormSavedDto)
  unsave(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer: AuthUser,
  ): Promise<DormSavedDto> {
    return this.dorms.setSaved(id, false, viewer);
  }

  @ApiBearerAuth()
  @Get(':id/manage')
  @ApiOperation({
    summary: 'Güncelleme ekranı: yurdun şu anki bilgileri ve son talebin durumu (yetkili)',
  })
  @ApiDataResponse(DormManageDto)
  manage(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer: AuthUser,
  ): Promise<DormManageDto> {
    return this.dorms.manage(id, viewer);
  }

  @ApiBearerAuth()
  @Post(':id/revisions')
  @ApiOperation({
    summary: 'Bilgi ve fiyat güncellemesini onaya gönder (yetkili; bekleyen talebin yerine geçer)',
  })
  @ApiDataResponse(DormRevisionDto, { status: 201 })
  submitRevision(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SubmitDormRevisionDto,
    @CurrentUser() viewer: AuthUser,
  ): Promise<DormRevisionDto> {
    return this.dorms.submitRevision(id, dto, viewer);
  }
}
