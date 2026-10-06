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
import { HideTargetDto } from '../reports/dto/report-input.dto.js';
import { ReportsService } from '../reports/reports.service.js';
import { CommentsModerationService } from './comments-moderation.service.js';
import { CommentAdminDto } from './dto/comment-admin.dto.js';
import { AdminListCommentsQueryDto } from './dto/comment-input.dto.js';

/**
 * Panel → Moderasyon → Yorumlar. Admin ve moderatör.
 * Kaldır/geri al reports modülünden geçer: açık şikayetler kapanır, işlem kaydı düşer.
 */
@ApiTags('admin/comments')
@ApiBearerAuth()
@Roles(Role.ADMIN, Role.MODERATOR)
@Controller('admin/comments')
export class CommentsAdminController {
  constructor(
    private readonly moderation: CommentsModerationService,
    private readonly reports: ReportsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Bütün yorumlar (en yeni önce; durum, tür ve metin süzgeci)' })
  @ApiPaginatedResponse(CommentAdminDto)
  list(@Query() query: AdminListCommentsQueryDto): Promise<Paginated<CommentAdminDto>> {
    return this.moderation.adminList(query);
  }

  @Post(':id/hide')
  @ApiOperation({ summary: 'Yorumu kaldır (gerekçe yazara bildirilir)' })
  @ApiDataResponse(CommentAdminDto, { status: 201 })
  async hide(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: HideTargetDto,
    @CurrentUser() user: AuthUser,
  ): Promise<CommentAdminDto> {
    await this.reports.hide('COMMENT', id, dto.reason, user.id);
    return this.moderation.adminOne(id);
  }

  @Post(':id/restore')
  @ApiOperation({ summary: 'Kaldırılan yorumu yeniden yayına al' })
  @ApiDataResponse(CommentAdminDto, { status: 201 })
  async restore(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ): Promise<CommentAdminDto> {
    await this.reports.restore('COMMENT', id, user.id);
    return this.moderation.adminOne(id);
  }
}
