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
  PaginationQueryDto,
  Public,
} from '../../common/index.js';
import { CommentsService } from './comments.service.js';
import {
  CommentTargetQueryDto,
  CreateCommentDto,
  ListCommentsQueryDto,
  UpdateCommentDto,
} from './dto/comment-input.dto.js';
import { CommentDto, CommentSummaryDto, HelpfulDto, MyCommentDto } from './dto/comment.dto.js';

/**
 * Ortak yorum ve puan uç noktaları. Sahibi: Üye 6
 * Sabit yollar (summary, mine) :id'den önce tanımlıdır.
 */
@ApiTags('comments')
@Controller('comments')
export class CommentsController {
  constructor(private readonly comments: CommentsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Bir kaydın yorumları (targetType + targetId)' })
  @ApiPaginatedResponse(CommentDto)
  list(
    @Query() query: ListCommentsQueryDto,
    @CurrentUser() viewer?: AuthUser,
  ): Promise<Paginated<CommentDto>> {
    return this.comments.list(query, viewer);
  }

  @Public()
  @Get('summary')
  @ApiOperation({ summary: 'Ortalama puan, yıldız dağılımı ve giriş yapanın kendi yorumu' })
  @ApiDataResponse(CommentSummaryDto)
  summary(
    @Query() query: CommentTargetQueryDto,
    @CurrentUser() viewer?: AuthUser,
  ): Promise<CommentSummaryDto> {
    return this.comments.summary(query, viewer);
  }

  @ApiBearerAuth()
  @Get('mine')
  @ApiOperation({ summary: 'Yorumlarım (kaldırılanlar gerekçesiyle)' })
  @ApiPaginatedResponse(MyCommentDto)
  mine(
    @Query() query: PaginationQueryDto,
    @CurrentUser() viewer: AuthUser,
  ): Promise<Paginated<MyCommentDto>> {
    return this.comments.mine(query, viewer);
  }

  @ApiBearerAuth()
  @Post()
  @ApiOperation({ summary: 'Yorum yaz (kayıt başına bir yorum)' })
  @ApiDataResponse(CommentDto, { status: 201 })
  create(@Body() dto: CreateCommentDto, @CurrentUser() viewer: AuthUser): Promise<CommentDto> {
    return this.comments.create(dto, viewer);
  }

  @ApiBearerAuth()
  @Patch(':id')
  @ApiOperation({ summary: 'Kendi yorumunu düzenle' })
  @ApiDataResponse(CommentDto)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCommentDto,
    @CurrentUser() viewer: AuthUser,
  ): Promise<CommentDto> {
    return this.comments.update(id, dto, viewer);
  }

  @ApiBearerAuth()
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Kendi yorumunu sil' })
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() viewer: AuthUser): Promise<void> {
    return this.comments.remove(id, viewer);
  }

  @ApiBearerAuth()
  @Post(':id/helpful')
  @ApiOperation({ summary: '"Faydalı" de' })
  @ApiDataResponse(HelpfulDto, { status: 201 })
  helpful(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer: AuthUser,
  ): Promise<HelpfulDto> {
    return this.comments.setHelpful(id, viewer, true);
  }

  @ApiBearerAuth()
  @Delete(':id/helpful')
  @ApiOperation({ summary: '"Faydalı" oyunu geri al' })
  @ApiDataResponse(HelpfulDto)
  unhelpful(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer: AuthUser,
  ): Promise<HelpfulDto> {
    return this.comments.setHelpful(id, viewer, false);
  }
}
