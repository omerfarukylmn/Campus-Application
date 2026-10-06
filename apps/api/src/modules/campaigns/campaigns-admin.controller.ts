import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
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
import { CampaignsService } from './campaigns.service.js';
import { AdminListCampaignsQueryDto, CampaignReasonDto } from './dto/campaign-input.dto.js';
import { CampaignAdminDto } from './dto/campaign.dto.js';

/** Onay kuyruğu → Kampanyalar (SKS). Admin ve moderatör onaylar/reddeder. */
@ApiTags('admin/campaigns')
@ApiBearerAuth()
@Roles(Role.ADMIN, Role.MODERATOR)
@Controller('admin/campaigns')
export class CampaignsAdminController {
  constructor(private readonly campaigns: CampaignsService) {}

  @Get()
  @ApiOperation({ summary: 'Kampanyalar (status=PENDING: onay kuyruğu, en eski önce)' })
  @ApiPaginatedResponse(CampaignAdminDto)
  list(@Query() query: AdminListCampaignsQueryDto): Promise<Paginated<CampaignAdminDto>> {
    return this.campaigns.adminList(query);
  }

  @Post(':id/approve')
  @ApiOperation({ summary: 'Onayla (sahiplere ve öğrencilere bildirim gider)' })
  @ApiDataResponse(CampaignAdminDto, { status: 201 })
  approve(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ): Promise<CampaignAdminDto> {
    return this.campaigns.approve(id, user.id);
  }

  @Post(':id/reject')
  @ApiOperation({ summary: 'Gerekçeyle reddet' })
  @ApiDataResponse(CampaignAdminDto, { status: 201 })
  reject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CampaignReasonDto,
    @CurrentUser() user: AuthUser,
  ): Promise<CampaignAdminDto> {
    return this.campaigns.reject(id, dto.reason, user.id);
  }
}
