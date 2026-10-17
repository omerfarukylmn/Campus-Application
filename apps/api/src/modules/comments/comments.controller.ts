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
import { CommentRepliesService } from './comment-replies.service.js';
import { CommentsService } from './comments.service.js';
import {
  CommentTargetQueryDto,
  CreateCommentDto,
  ListCommentsQueryDto,
  ReplyInputDto,
  UpdateCommentDto,
} from './dto/comment-input.dto.js';
import {
  CommentDto,
  CommentReplyDto,
  CommentSummaryDto,
  HelpfulDto,
  MyCommentDto,
} from './dto/comment.dto.js';

/**
 * Ortak yorum ve puan uç noktaları; yorumlara cevap. Sahibi: Üye 6
 * Sabit yollar (summary, mine, users/:userId, replies/:replyId) :id'den önce tanımlıdır.
 */
@ApiTags('comments')
@Controller('comments')
export class CommentsController {
  constructor(
    private readonly comments: CommentsService,
    private readonly replies: CommentRepliesService,
  ) {}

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
  @Get('users/:userId')
  @ApiOperation({ summary: 'Bir kullanıcının yayındaki yorumları (profil sayfası)' })
  @ApiPaginatedResponse(MyCommentDto)
  byAuthor(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Query() query: PaginationQueryDto,
    @CurrentUser() viewer: AuthUser,
  ): Promise<Paginated<MyCommentDto>> {
    return this.comments.byAuthor(userId, query, viewer);
  }

  @ApiBearerAuth()
  @Patch('replies/:replyId')
  @ApiOperation({ summary: 'Kendi cevabını düzenle' })
  @ApiDataResponse(CommentReplyDto)
  updateReply(
    @Param('replyId', ParseUUIDPipe) replyId: string,
    @Body() dto: ReplyInputDto,
    @CurrentUser() viewer: AuthUser,
  ): Promise<CommentReplyDto> {
    return this.replies.update(replyId, dto.body, viewer);
  }

  @ApiBearerAuth()
  @Delete('replies/:replyId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Kendi cevabını sil' })
  removeReply(
    @Param('replyId', ParseUUIDPipe) replyId: string,
    @CurrentUser() viewer: AuthUser,
  ): Promise<void> {
    return this.replies.remove(replyId, viewer);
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

  @Public()
  @Get(':id/replies')
  @ApiOperation({ summary: 'Yorumun bütün cevapları (eskiden yeniye)' })
  @ApiDataResponse(CommentReplyDto, { isArray: true })
  listReplies(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer?: AuthUser,
  ): Promise<CommentReplyDto[]> {
    return this.replies.list(id, viewer);
  }

  @ApiBearerAuth()
  @Post(':id/replies')
  @ApiOperation({ summary: 'Yoruma cevap yaz (yorum sahibine bildirim gider)' })
  @ApiDataResponse(CommentReplyDto, { status: 201 })
  reply(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReplyInputDto,
    @CurrentUser() viewer: AuthUser,
  ): Promise<CommentReplyDto> {
    return this.replies.create(id, dto.body, viewer);
  }
}
