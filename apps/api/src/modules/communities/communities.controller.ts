import {
  Body,
  Controller,
  Delete,
  Get,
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
import { CommunitiesService } from './communities.service.js';
import { CommunityDto, CommunitySummaryDto, FollowDto } from './dto/community.dto.js';
import { ListCommunitiesQueryDto } from './dto/list-communities-query.dto.js';
import { UpdateCommunityInfoDto } from './dto/update-community-info.dto.js';

/** Topluluk listesi, profili, takip ve yöneticinin bilgi düzenlemesi. Sahibi: Üye 3 */
@ApiTags('communities')
@Controller('communities')
export class CommunitiesController {
  constructor(private readonly communities: CommunitiesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Topluluklar (en çok takip edilen önce)' })
  @ApiPaginatedResponse(CommunitySummaryDto)
  list(
    @Query() query: ListCommunitiesQueryDto,
    @CurrentUser() viewer?: AuthUser,
  ): Promise<Paginated<CommunitySummaryDto>> {
    return this.communities.list(query, viewer);
  }

  @ApiBearerAuth()
  @Get('managed')
  @ApiOperation({ summary: 'Yönettiğim topluluklar' })
  @ApiDataResponse(CommunitySummaryDto, { isArray: true })
  managed(@CurrentUser() viewer: AuthUser): Promise<CommunitySummaryDto[]> {
    return this.communities.managed(viewer);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Topluluk profili' })
  @ApiDataResponse(CommunityDto)
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer?: AuthUser,
  ): Promise<CommunityDto> {
    return this.communities.findOne(id, viewer);
  }

  @ApiBearerAuth()
  @Patch(':id')
  @ApiOperation({ summary: 'Topluluk bilgilerini düzenle (yönetici)' })
  @ApiDataResponse(CommunityDto)
  updateInfo(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCommunityInfoDto,
    @CurrentUser() viewer: AuthUser,
  ): Promise<CommunityDto> {
    return this.communities.updateInfo(id, dto, viewer);
  }

  @ApiBearerAuth()
  @Post(':id/follow')
  @ApiOperation({ summary: 'Takip et' })
  @ApiDataResponse(FollowDto, { status: 201 })
  follow(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer: AuthUser,
  ): Promise<FollowDto> {
    return this.communities.follow(id, viewer.id);
  }

  @ApiBearerAuth()
  @Delete(':id/follow')
  @ApiOperation({ summary: 'Takibi bırak' })
  @ApiDataResponse(FollowDto)
  unfollow(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer: AuthUser,
  ): Promise<FollowDto> {
    return this.communities.unfollow(id, viewer.id);
  }
}
