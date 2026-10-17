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
import { CommunitiesService } from './communities.service.js';
import {
  AdminListCommunitiesQueryDto,
  CommunityAdminDto,
  CreateCommunityDto,
  SetCommunityManagersDto,
  UpdateCommunityDto,
} from './dto/community-admin.dto.js';

@ApiTags('admin/communities')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('admin/communities')
export class CommunitiesAdminController {
  constructor(private readonly communities: CommunitiesService) {}

  @Get()
  @ApiOperation({ summary: 'Tüm topluluklar (pasifler dahil)' })
  @ApiPaginatedResponse(CommunityAdminDto)
  list(@Query() query: AdminListCommunitiesQueryDto): Promise<Paginated<CommunityAdminDto>> {
    return this.communities.adminList(query);
  }

  @Post()
  @ApiOperation({ summary: 'Topluluk ekle' })
  @ApiDataResponse(CommunityAdminDto, { status: HttpStatus.CREATED })
  create(
    @Body() dto: CreateCommunityDto,
    @CurrentUser() user: AuthUser,
  ): Promise<CommunityAdminDto> {
    return this.communities.create(dto, user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Topluluğu güncelle' })
  @ApiDataResponse(CommunityAdminDto)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCommunityDto,
    @CurrentUser() user: AuthUser,
  ): Promise<CommunityAdminDto> {
    return this.communities.update(id, dto, user.id);
  }

  @Put(':id/managers')
  @ApiOperation({
    summary: 'Topluluk yöneticilerini belirle (görev; yeni yöneticiye bildirim ve e-posta gider)',
  })
  @ApiDataResponse(CommunityAdminDto)
  setManagers(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetCommunityManagersDto,
    @CurrentUser() user: AuthUser,
  ): Promise<CommunityAdminDto> {
    return this.communities.setManagers(id, dto.userIds, user.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Topluluğu kaldır' })
  @ApiNoContentResponse()
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser): Promise<void> {
    return this.communities.remove(id, user.id);
  }
}
