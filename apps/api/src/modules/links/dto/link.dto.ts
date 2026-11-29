import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { Link } from '../../../generated/prisma/client.js';

/** API'nin döndürdüğü link. Veritabanı modelini doğrudan döndürmeyin; her zaman bir DTO'ya çevirin. */
export class LinkDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'OBS' })
  title: string;

  @ApiProperty({ example: 'https://obs.firat.edu.tr' })
  url: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'https://apps.apple.com/tr/app/elaz%C4%B1%C4%9F-ula%C5%9F%C4%B1m/id1128652035',
    description: "iPhone'da açılacak adres (boşsa url)",
  })
  iosUrl: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'https://play.google.com/store/apps/details?id=com.asis.elazigulasim',
    description: "Android'de açılacak adres (boşsa url)",
  })
  androidUrl: string | null;

  @ApiPropertyOptional({ example: 'school', nullable: true, type: String })
  icon: string | null;

  @ApiProperty({ example: 0 })
  sortOrder: number;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty({ format: 'date-time' })
  createdAt: string;

  @ApiProperty({ format: 'date-time' })
  updatedAt: string;
}

export function toLinkDto(link: Link): LinkDto {
  return {
    id: link.id,
    title: link.title,
    url: link.url,
    iosUrl: link.iosUrl,
    androidUrl: link.androidUrl,
    icon: link.icon,
    sortOrder: link.sortOrder,
    isActive: link.isActive,
    createdAt: link.createdAt.toISOString(),
    updatedAt: link.updatedAt.toISOString(),
  };
}
