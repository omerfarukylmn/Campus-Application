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
import {
  ApiDataResponse,
  ApiPaginatedResponse,
  type AuthUser,
  CurrentUser,
  type Paginated,
  Public,
} from '../../common/index.js';
import { CampaignsService } from './campaigns.service.js';
import {
  CreateCampaignDto,
  ListCampaignsQueryDto,
  ManagedCampaignsQueryDto,
  UpdateCampaignDto,
} from './dto/campaign-input.dto.js';
import {
  CampaignDto,
  CampaignSummaryDto,
  ManagedCampaignDto,
  ReminderDto,
} from './dto/campaign.dto.js';

/** Kampanyalar ve işletme sahibinin işleri. Sahibi: Üye 5 (sabit yollar :id'den önce) */
@ApiTags('campaigns')
@Controller('campaigns')
export class CampaignsController {
  constructor(private readonly campaigns: CampaignsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Geçerli kampanyalar (işletme türü süzgeci)' })
  @ApiPaginatedResponse(CampaignSummaryDto)
  list(@Query() query: ListCampaignsQueryDto): Promise<Paginated<CampaignSummaryDto>> {
    return this.campaigns.list(query);
  }

  @ApiBearerAuth()
  @Get('managed')
  @ApiOperation({ summary: 'İşletmemin bütün kampanyaları (taslak, onayda, reddedilen dahil)' })
  @ApiPaginatedResponse(ManagedCampaignDto)
  managed(
    @Query() query: ManagedCampaignsQueryDto,
    @CurrentUser() viewer: AuthUser,
  ): Promise<Paginated<ManagedCampaignDto>> {
    return this.campaigns.managed(query, viewer);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Kampanya detayı (indirim kodu yalnızca giriş yapana)' })
  @ApiDataResponse(CampaignDto)
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer?: AuthUser,
  ): Promise<CampaignDto> {
    return this.campaigns.findOne(id, viewer);
  }

  @ApiBearerAuth()
  @Post()
  @ApiOperation({ summary: 'Kampanya oluştur (submit: true ise onaya gönderir)' })
  @ApiDataResponse(CampaignDto, { status: 201 })
  create(@Body() dto: CreateCampaignDto, @CurrentUser() viewer: AuthUser): Promise<CampaignDto> {
    return this.campaigns.create(dto, viewer);
  }

  @ApiBearerAuth()
  @Patch(':id')
  @ApiOperation({ summary: 'Taslak veya reddedilen kampanyayı düzenle' })
  @ApiDataResponse(CampaignDto)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCampaignDto,
    @CurrentUser() viewer: AuthUser,
  ): Promise<CampaignDto> {
    return this.campaigns.update(id, dto, viewer);
  }

  @ApiBearerAuth()
  @Post(':id/remind')
  @ApiOperation({ summary: 'Hatırlat: başlarken ve bitmesine bir gün kala bildirim gelir' })
  @ApiDataResponse(ReminderDto, { status: 201 })
  remind(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer: AuthUser,
  ): Promise<ReminderDto> {
    return this.campaigns.remind(id, viewer);
  }

  @ApiBearerAuth()
  @Delete(':id/remind')
  @ApiOperation({ summary: 'Hatırlatmayı kapat' })
  @ApiDataResponse(ReminderDto)
  unremind(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer: AuthUser,
  ): Promise<ReminderDto> {
    return this.campaigns.unremind(id, viewer);
  }

  @ApiBearerAuth()
  @Post(':id/submit')
  @ApiOperation({ summary: 'Onaya gönder' })
  @ApiDataResponse(CampaignDto, { status: 201 })
  submit(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer: AuthUser,
  ): Promise<CampaignDto> {
    return this.campaigns.submit(id, viewer);
  }

  @ApiBearerAuth()
  @Post(':id/end')
  @ApiOperation({ summary: 'Yayındaki kampanyayı hemen bitir' })
  @ApiDataResponse(CampaignDto, { status: 201 })
  end(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer: AuthUser,
  ): Promise<CampaignDto> {
    return this.campaigns.end(id, viewer);
  }

  @ApiBearerAuth()
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Kampanyayı sil (yayında veya onayda değilse)' })
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() viewer: AuthUser): Promise<void> {
    return this.campaigns.remove(id, viewer);
  }
}
