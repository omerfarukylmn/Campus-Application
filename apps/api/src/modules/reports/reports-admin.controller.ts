import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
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
  AdminListReportsQueryDto,
  DismissReportsDto,
  HideTargetDto,
  ReportTargetParamsDto,
} from './dto/report-input.dto.js';
import { ReportDetailDto, ReportGroupDto } from './dto/report.dto.js';
import { ReportsService } from './reports.service.js';

/** Moderasyon kuyruğu. Admin ve moderatör. Şikayet edenlerin kimliği gösterilmez. */
@ApiTags('admin/reports')
@ApiBearerAuth()
@Roles(Role.ADMIN, Role.MODERATOR)
@Controller('admin/reports')
export class ReportsAdminController {
  constructor(private readonly reports: ReportsService) {}

  @Get()
  @ApiOperation({ summary: 'Şikayet edilen içerikler (içerik başına bir satır; varsayılan: açık)' })
  @ApiPaginatedResponse(ReportGroupDto)
  list(@Query() query: AdminListReportsQueryDto): Promise<Paginated<ReportGroupDto>> {
    return this.reports.adminQueue(query);
  }

  @Get(':targetType/:targetId')
  @ApiOperation({ summary: 'İçerik ve ona gelen bütün şikayetler' })
  @ApiDataResponse(ReportDetailDto)
  detail(@Param() params: ReportTargetParamsDto): Promise<ReportDetailDto> {
    return this.reports.adminDetail(params.targetType, params.targetId);
  }

  @Post(':targetType/:targetId/hide')
  @ApiOperation({ summary: 'İçeriği kaldır (gerekçe yazara gider; şikayet edenlere bildirim)' })
  @ApiDataResponse(ReportDetailDto, { status: 201 })
  hide(
    @Param() params: ReportTargetParamsDto,
    @Body() dto: HideTargetDto,
    @CurrentUser() user: AuthUser,
  ): Promise<ReportDetailDto> {
    return this.reports.hide(params.targetType, params.targetId, dto.reason, user.id);
  }

  @Post(':targetType/:targetId/dismiss')
  @ApiOperation({ summary: 'Sorun yok: açık şikayetleri kapat' })
  @ApiDataResponse(ReportDetailDto, { status: 201 })
  dismiss(
    @Param() params: ReportTargetParamsDto,
    @Body() dto: DismissReportsDto,
    @CurrentUser() user: AuthUser,
  ): Promise<ReportDetailDto> {
    return this.reports.dismiss(params.targetType, params.targetId, dto.note, user.id);
  }

  @Post(':targetType/:targetId/restore')
  @ApiOperation({ summary: 'Kaldırılan içeriği yeniden yayına al' })
  @ApiDataResponse(ReportDetailDto, { status: 201 })
  restore(
    @Param() params: ReportTargetParamsDto,
    @CurrentUser() user: AuthUser,
  ): Promise<ReportDetailDto> {
    return this.reports.restore(params.targetType, params.targetId, user.id);
  }
}
