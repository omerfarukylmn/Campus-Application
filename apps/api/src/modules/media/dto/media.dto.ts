import { ApiProperty } from '@nestjs/swagger';
import {
  MEDIA_CONTENT_TYPES,
  MEDIA_PURPOSES,
  MEDIA_RULES,
  type MediaContentType,
  type MediaPurpose,
} from '@kampus/shared';
import { IsIn, IsInt, Max, Min } from 'class-validator';

export class CreateMediaUploadDto {
  @ApiProperty({ enum: MEDIA_PURPOSES, enumName: 'MediaPurpose' })
  @IsIn(MEDIA_PURPOSES)
  purpose: MediaPurpose;

  @ApiProperty({ enum: MEDIA_CONTENT_TYPES, enumName: 'MediaContentType' })
  @IsIn(MEDIA_CONTENT_TYPES)
  contentType: MediaContentType;

  @ApiProperty({ example: 1_250_000, description: 'Dosya boyutu (bayt), en fazla 10 MB' })
  @IsInt()
  @Min(1)
  @Max(MEDIA_RULES.MAX_BYTES)
  size: number;
}

/** Telefon dosyayı uploadUrl'e PUT ile (headers eklenerek) gönderir, sonra fileUrl'i kayda yazar */
export class MediaUploadTargetDto {
  @ApiProperty({ example: 'listing/2026/10/5a1c2c1e-2f6a-4b6e-9d0a-3f7a1f2b8c11.jpg' })
  key: string;

  @ApiProperty({ description: 'Dosyanın gönderileceği adres (15 dk geçerli)' })
  uploadUrl: string;

  @ApiProperty({ enum: ['PUT'] })
  method: 'PUT';

  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'string' },
    example: { 'content-type': 'image/jpeg' },
  })
  headers: Record<string, string>;

  @ApiProperty({ description: 'Yükleme bitince fotoğrafın adresi; kayda bu yazılır' })
  fileUrl: string;

  @ApiProperty({ format: 'date-time' })
  expiresAt: string;
}
