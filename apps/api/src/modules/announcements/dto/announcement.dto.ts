import { ApiProperty } from '@nestjs/swagger';
import type { Announcement, Prisma } from '../../../generated/prisma/client.js';
import { AnnouncementCategory } from '../../../generated/prisma/enums.js';

/** Ayrıntıda yazan kişi ve hedef bölüm de okunur */
export const announcementInclude = {
  author: { select: { id: true, fullName: true, deletedAt: true } },
  department: { select: { id: true, name: true } },
} satisfies Prisma.AnnouncementInclude;

export type AnnouncementRecord = Prisma.AnnouncementGetPayload<{
  include: typeof announcementInclude;
}>;

export const ANNOUNCEMENT_CATEGORIES = Object.values(AnnouncementCategory);

export class KeyDateDto {
  @ApiProperty({ example: 'Final sınavları' })
  label: string;

  @ApiProperty({ example: '5–16 Oca 2027' })
  value: string;
}

export class AttachmentDto {
  @ApiProperty({ example: 'Final_Programi_Guz_2026.pdf' })
  name: string;

  @ApiProperty({ example: 'https://www.firat.edu.tr/files/final-programi.pdf' })
  url: string;
}

/** Listelerde dönen kısa duyuru (metnin tamamı yok) */
export class AnnouncementSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Güz dönemi final sınav programı açıklandı' })
  title: string;

  @ApiProperty({ example: 'Final sınavları 5–16 Oca 2027 tarihleri arasında yapılacak.' })
  excerpt: string;

  @ApiProperty({ enum: ANNOUNCEMENT_CATEGORIES, enumName: 'AnnouncementCategory' })
  category: AnnouncementCategory;

  @ApiProperty({ example: 'Öğrenci İşleri' })
  unit: string;

  @ApiProperty()
  isPinned: boolean;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  publishedAt: string | null;
}

/** Duyuruyu yazan personel */
export class AnnouncementAuthorDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Deniz Aydın' })
  fullName: string;
}

/** Bölüm duyurusunun hedef bölümü */
export class AnnouncementDepartmentDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Bilgisayar Mühendisliği' })
  name: string;
}

/** Duyuru detayı */
export class AnnouncementDto extends AnnouncementSummaryDto {
  @ApiProperty({ description: 'Düz metin; paragraflar boş satırla ayrılır' })
  body: string;

  @ApiProperty({ type: KeyDateDto, isArray: true })
  keyDates: KeyDateDto[];

  @ApiProperty({ type: AttachmentDto, isArray: true })
  attachments: AttachmentDto[];

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  expiresAt: string | null;

  @ApiProperty({
    type: AnnouncementAuthorDto,
    nullable: true,
    description: 'Duyuruyu yazan personel; yöneticinin panelden yazdıklarında boş',
  })
  author: AnnouncementAuthorDto | null;

  @ApiProperty({
    type: AnnouncementDepartmentDto,
    nullable: true,
    description: 'Bölüm duyurusu: yalnızca bu bölümün "Bölümüm" sekmesinde görünür',
  })
  department: AnnouncementDepartmentDto | null;
}

export const ANNOUNCEMENT_STATUSES = ['DRAFT', 'SCHEDULED', 'PUBLISHED', 'EXPIRED'] as const;
export type AnnouncementStatus = (typeof ANNOUNCEMENT_STATUSES)[number];

/** Panelde dönen duyuru: durum ve bildirim bilgisiyle */
export class AnnouncementAdminDto extends AnnouncementDto {
  @ApiProperty({ enum: ANNOUNCEMENT_STATUSES, enumName: 'AnnouncementStatus' })
  status: AnnouncementStatus;

  @ApiProperty({
    description:
      'Yayına girince bildirim gönderilir: bölüm duyurusunda o bölümün öğrencilerine, değilse herkese',
  })
  notify: boolean;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  notifiedAt: string | null;

  @ApiProperty({ format: 'date-time' })
  createdAt: string;

  @ApiProperty({ format: 'date-time' })
  updatedAt: string;
}

/**
 * Listedeki kısa metin: baştaki paragraflar tek satıra indirilip kısaltılır. İlk paragraf
 * "Sevgili öğrencilerimiz," gibi kısa bir hitapsa sonraki paragraf da eklenir.
 */
export function excerptOf(body: string, max = 160): string {
  let text = '';
  for (const paragraph of body.split(/\n\s*\n/)) {
    const flat = paragraph.replace(/\s+/g, ' ').trim();
    if (!flat) continue;
    text = text ? `${text} ${flat}` : flat;
    if (text.length >= 40) break;
  }
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

export function statusOf(announcement: Announcement, now = new Date()): AnnouncementStatus {
  if (!announcement.publishedAt) return 'DRAFT';
  if (announcement.publishedAt > now) return 'SCHEDULED';
  if (announcement.expiresAt && announcement.expiresAt <= now) return 'EXPIRED';
  return 'PUBLISHED';
}

const asList = <T>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);

export function toAnnouncementSummaryDto(announcement: Announcement): AnnouncementSummaryDto {
  return {
    id: announcement.id,
    title: announcement.title,
    excerpt: excerptOf(announcement.body),
    category: announcement.category,
    unit: announcement.unit,
    isPinned: announcement.isPinned,
    publishedAt: announcement.publishedAt?.toISOString() ?? null,
  };
}

export function toAnnouncementDto(announcement: AnnouncementRecord): AnnouncementDto {
  const { author, department } = announcement;
  return {
    ...toAnnouncementSummaryDto(announcement),
    body: announcement.body,
    keyDates: asList<KeyDateDto>(announcement.keyDates),
    attachments: asList<AttachmentDto>(announcement.attachments),
    expiresAt: announcement.expiresAt?.toISOString() ?? null,
    // Hesabını silen kişinin adı gösterilmez
    author: author && !author.deletedAt ? { id: author.id, fullName: author.fullName } : null,
    department: department ? { id: department.id, name: department.name } : null,
  };
}

export function toAnnouncementAdminDto(announcement: AnnouncementRecord): AnnouncementAdminDto {
  return {
    ...toAnnouncementDto(announcement),
    status: statusOf(announcement),
    notify: announcement.notify,
    notifiedAt: announcement.notifiedAt?.toISOString() ?? null,
    createdAt: announcement.createdAt.toISOString(),
    updatedAt: announcement.updatedAt.toISOString(),
  };
}
