import { Body, Controller, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiDataResponse, type AuthUser, CurrentUser } from '../../common/index.js';
import { CreateReportDto } from './dto/report-input.dto.js';
import { ReportReceiptDto } from './dto/report.dto.js';
import { ReportsService } from './reports.service.js';

/** Şikayet et. Sahibi: Üye 6 */
@ApiTags('reports')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Post()
  @ApiOperation({
    summary: 'Bir yorumu veya ilanı şikayet et (kişi başına içerik başına bir kez)',
  })
  @ApiDataResponse(ReportReceiptDto, { status: 201 })
  create(@Body() dto: CreateReportDto, @CurrentUser() user: AuthUser): Promise<ReportReceiptDto> {
    return this.reports.create(dto, user);
  }
}
