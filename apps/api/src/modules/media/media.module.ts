import { Module } from '@nestjs/common';
import { MediaController } from './media.controller.js';
import { MediaService } from './media.service.js';

/**
 * media modülü — Sahibi: Üye 7
 * Fotoğraf yükleme. Depo .env'deki MEDIA_DRIVER ile seçilir: local (sunucunun diski, varsayılan)
 * veya s3 (Cloudflare R2, AWS S3; telefon dosyayı önceden imzalanmış adresle doğrudan gönderir).
 * Fotoğraf kullanan modüller MediaModule'ü içe aktarıp MediaService.claim() ile denetler.
 */
@Module({
  controllers: [MediaController],
  providers: [MediaService],
  exports: [MediaService],
})
export class MediaModule {}
