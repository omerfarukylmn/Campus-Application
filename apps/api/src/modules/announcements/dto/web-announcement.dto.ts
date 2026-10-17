import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../../common/index.js';
import type { AnnouncementFeed, ExternalAnnouncement } from '../../../generated/prisma/client.js';
import { AnnouncementCategory, AnnouncementFeedKind } from '../../../generated/prisma/enums.js';
import {
  ANNOUNCEMENT_CATEGORIES,
  AnnouncementSummaryDto,
  AttachmentDto,
} from './announcement.dto.js';

const FEED_KINDS = Object.values(AnnouncementFeedKind);
const toBoolean = ({ value }: { value: unknown }) =>
  value === 'true' || value === '1' ? true : value === 'false' || value === '0' ? false : value;

/** Bölüm ya da üniversite sitesinden okunan duyuru (liste) */
export class WebAnnouncementDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ enum: FEED_KINDS, enumName: 'AnnouncementFeedKind' })
  source: AnnouncementFeedKind;

  @ApiProperty({ example: 'bilgisayarmf.firat.edu.tr', description: 'Duyurunun okunduğu site' })
  sourceHost: string;

  @ApiProperty({ example: 'https://bilgisayarmf.firat.edu.tr/announcements-detail/53881' })
  url: string;

  @ApiProperty({ example: 'Yaz Dönemi Staj Yapan Öğrencilerin Dikkatine' })
  title: string;

  @ApiProperty({ example: 'Staj defterlerini en geç 16 Ekim 2026 Cuma günü teslim…' })
  summary: string;

  @ApiProperty({ type: String, nullable: true })
  imageUrl: string | null;

  @ApiProperty({
    format: 'date-time',
    description: 'Sitedeki tarih; saat yazmıyorsa o günün 12:00’si (İstanbul)',
  })
  publishedAt: string;
}

/** Ayrıntı: metin ilk açılışta siteden okunur */
export class WebAnnouncementDetailDto extends WebAnnouncementDto {
  @ApiProperty({
    type: String,
    nullable: true,
    description:
      'Düz metin (paragraflar boş satırla ayrılır). null: site şu an okunamadı, tamamı sitede',
  })
  body: string | null;

  @ApiProperty({ type: AttachmentDto, isArray: true, description: 'Ekler ve bağlantılar' })
  attachments: AttachmentDto[];
}

export function toWebAnnouncementDto(
  item: ExternalAnnouncement & { feed: Pick<AnnouncementFeed, 'kind'> },
): WebAnnouncementDto {
  return {
    id: item.id,
    source: item.feed.kind,
    sourceHost: item.feedKey,
    url: item.url,
    title: item.title,
    summary: item.summary,
    imageUrl: item.imageUrl,
    publishedAt: item.publishedAt.toISOString(),
  };
}

export function toWebAnnouncementDetailDto(
  item: ExternalAnnouncement & { feed: Pick<AnnouncementFeed, 'kind'> },
): WebAnnouncementDetailDto {
  return {
    ...toWebAnnouncementDto(item),
    body: item.body,
    attachments: Array.isArray(item.attachments)
      ? (item.attachments as unknown as AttachmentDto[])
      : [],
  };
}

export const DEPARTMENT_FEED_STATES = ['OK', 'NO_DEPARTMENT', 'NO_WEBSITE'] as const;
export type DepartmentFeedState = (typeof DEPARTMENT_FEED_STATES)[number];

export class FeedDepartmentDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Bilgisayar Mühendisliği' })
  name: string;

  @ApiProperty({ example: 'Mühendislik Fakültesi' })
  faculty: string;

  @ApiProperty({ type: String, nullable: true, example: 'https://bilgisayarmf.firat.edu.tr' })
  websiteUrl: string | null;
}

/** "Bölümüm" sekmesi: öğrencinin bölüm sitesindeki duyurular */
export class DepartmentFeedDto {
  @ApiProperty({
    enum: DEPARTMENT_FEED_STATES,
    enumName: 'DepartmentFeedState',
    description:
      'OK: liste hazır · NO_DEPARTMENT: profilde bölüm seçilmemiş · NO_WEBSITE: bölümün sitesi tanımlı değil',
  })
  state: DepartmentFeedState;

  @ApiProperty({ type: FeedDepartmentDto, nullable: true })
  department: FeedDepartmentDto | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'Siteden en son başarıyla okunduğu an',
  })
  syncedAt: string | null;

  @ApiProperty({ description: 'Son okuma denemesi başarısız oldu (liste eski olabilir)' })
  failing: boolean;

  @ApiProperty({ type: WebAnnouncementDto, isArray: true, description: 'En yeni 50 duyuru' })
  items: WebAnnouncementDto[];

  @ApiProperty({
    type: AnnouncementSummaryDto,
    isArray: true,
    description:
      'Bölümün personelinin uygulamadan yazdığı duyurular (en yeni 20); site tanımlı olmasa da dolar',
  })
  announcements: AnnouncementSummaryDto[];
}

export class DepartmentFeedQueryDto {
  @ApiPropertyOptional({
    description: 'Çekip yenileme: site 1 dakikadan eski okunduysa hemen okunur',
  })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  refresh?: boolean;
}

export const UNIVERSITY_FEED_SOURCES = ['ALL', 'APP', 'WEB'] as const;
export type UniversityFeedSource = (typeof UNIVERSITY_FEED_SOURCES)[number];

export class UniversityFeedQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: UNIVERSITY_FEED_SOURCES,
    description:
      'APP: panelden yayımlananlar · WEB: firat.edu.tr · ALL (varsayılan): ikisi tarih sırasıyla',
  })
  @IsOptional()
  @IsIn(UNIVERSITY_FEED_SOURCES)
  source?: UniversityFeedSource;

  @ApiPropertyOptional({
    enum: ANNOUNCEMENT_CATEGORIES,
    enumName: 'AnnouncementCategory',
    description: 'Verilirse yalnızca o kategorideki panel duyuruları gelir',
  })
  @IsOptional()
  @IsIn(ANNOUNCEMENT_CATEGORIES)
  category?: AnnouncementCategory;

  @ApiPropertyOptional({
    description: 'Çekip yenileme: firat.edu.tr 1 dakikadan eski okunduysa hemen okunur',
  })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  refresh?: boolean;
}

export const UNIVERSITY_FEED_ITEM_KINDS = ['APP', 'WEB'] as const;

/** "Üniversite" sekmesindeki satır: panel duyurusu ya da firat.edu.tr duyurusu */
export class UniversityFeedItemDto {
  @ApiProperty({ enum: UNIVERSITY_FEED_ITEM_KINDS, enumName: 'UniversityFeedItemKind' })
  kind: (typeof UNIVERSITY_FEED_ITEM_KINDS)[number];

  @ApiProperty({ type: AnnouncementSummaryDto, nullable: true, description: 'kind = APP ise' })
  announcement: AnnouncementSummaryDto | null;

  @ApiProperty({ type: WebAnnouncementDto, nullable: true, description: 'kind = WEB ise' })
  web: WebAnnouncementDto | null;
}

/** Panel: okunan siteler ve durumları */
export class AnnouncementFeedAdminDto {
  @ApiProperty({ example: 'bilgisayarmf.firat.edu.tr' })
  key: string;

  @ApiProperty({ enum: FEED_KINDS, enumName: 'AnnouncementFeedKind' })
  kind: AnnouncementFeedKind;

  @ApiProperty({ example: 'https://bilgisayarmf.firat.edu.tr/announcements-all' })
  url: string;

  @ApiProperty({ type: String, isArray: true, description: 'Bu siteyi kullanan bölümler' })
  departments: string[];

  @ApiProperty({ example: 24 })
  itemCount: number;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  lastSyncedAt: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  lastSuccessAt: string | null;

  @ApiProperty({ type: String, nullable: true })
  lastError: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  lastRequestedAt: string | null;
}
