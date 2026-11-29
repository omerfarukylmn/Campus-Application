import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Req,
  Res,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { MEDIA_CONTENT_TYPES } from '@kampus/shared';
import type { Request, Response } from 'express';
import {
  ApiDataResponse,
  AppException,
  type AuthUser,
  CurrentUser,
  Public,
} from '../../common/index.js';
import { CreateMediaUploadDto, MediaUploadTargetDto } from './dto/media.dto.js';
import { MediaErrorCode } from './media.errors.js';
import { MediaService } from './media.service.js';
import { requestOrigin } from './request-origin.js';

/** Fotoğraf yükleme ve (yerel depoda) sunma. Sahibi: Üye 7 */
@ApiTags('media')
@Controller('media')
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @ApiBearerAuth()
  @Post('uploads')
  @ApiOperation({
    summary: 'Yükleme adresi al (sonra dosyayı uploadUrl adresine PUT ile gönder)',
  })
  @ApiDataResponse(MediaUploadTargetDto, { status: 201 })
  createUpload(
    @Body() dto: CreateMediaUploadDto,
    @CurrentUser() user: AuthUser,
    @Req() req: Request,
  ): Promise<MediaUploadTargetDto> {
    return this.media.createUpload(user.id, dto, requestOrigin(req));
  }

  @Public()
  @Put('upload/:token')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Yerel depo: dosyayı gönder (gövde: fotoğrafın kendisi)' })
  @ApiConsumes(...MEDIA_CONTENT_TYPES)
  @ApiNoContentResponse()
  async upload(@Param('token') token: string, @Req() req: Request): Promise<void> {
    await this.media.receiveLocal(
      token,
      req.headers['content-type'],
      Number(req.headers['content-length'] ?? 0),
      req,
    );
  }

  @Public()
  @Get('files/:purpose/:year/:month/:name')
  @ApiOperation({ summary: 'Yerel depo: fotoğrafı göster' })
  @ApiOkResponse({ description: 'Fotoğraf (image/jpeg, image/png, image/webp)' })
  async file(
    @Param('purpose') purpose: string,
    @Param('year') year: string,
    @Param('month') month: string,
    @Param('name') name: string,
    @Res() res: Response,
  ): Promise<void> {
    const file = await this.media.openLocal(`${purpose}/${year}/${month}/${name}`);
    if (!file) {
      throw new AppException(
        MediaErrorCode.MEDIA_NOT_FOUND,
        'Fotoğraf bulunamadı',
        HttpStatus.NOT_FOUND,
      );
    }
    res.setHeader('Content-Type', file.contentType);
    // Anahtar her yüklemede yeni; dosya hiç değişmez
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(file.path);
  }
}
