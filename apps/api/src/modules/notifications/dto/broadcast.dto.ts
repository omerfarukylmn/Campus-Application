import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length, Matches } from 'class-validator';

/** Panelden herkese gönderilen sistem bildirimi */
export class BroadcastDto {
  @ApiProperty({ example: 'Kampüs uygulaması güncellendi', minLength: 3, maxLength: 80 })
  @IsString()
  @Length(3, 80)
  title: string;

  @ApiProperty({ example: 'Yeni sürümde yemekhane menüsü ve harita eklendi.', maxLength: 240 })
  @IsString()
  @Length(3, 240)
  body: string;

  @ApiPropertyOptional({ example: '/announcements', description: 'Dokununca açılacak ekran' })
  @IsOptional()
  @Matches(/^\/[a-z0-9\-/]*$/i, { message: 'Uygulama içi yol / ile başlamalı' })
  route?: string;
}

export class BroadcastResultDto {
  @ApiProperty({ example: 1240, description: 'Bildirimin gittiği kullanıcı sayısı' })
  recipients: number;
}

export class NotificationStatsDto {
  @ApiProperty({ example: 860, description: 'Push alabilen telefon sayısı' })
  devices: number;

  @ApiProperty({ example: 812, description: 'En az bir telefonu kayıtlı kullanıcı' })
  usersWithDevices: number;

  @ApiProperty({ example: 15400, description: 'Son 7 günde oluşturulan bildirim' })
  sentLast7Days: number;
}
