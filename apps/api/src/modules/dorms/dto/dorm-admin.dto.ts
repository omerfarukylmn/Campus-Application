import { ApiProperty } from '@nestjs/swagger';
import { DORM_GENDERS, DORM_TYPES, type DormGender, type DormType } from '@kampus/shared';
import { DormDto, DormRoomDto } from './dorm.dto.js';
import { REVISION_STATUSES, type RevisionStatus } from './dorm-input.dto.js';

export class DormPersonDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Ayşe Yılmaz' })
  fullName: string;

  @ApiProperty({ example: 'ayse.yilmaz@firat.edu.tr' })
  email: string;
}

/** Panelde yurt: yetkilileri ve bekleyen güncellemesiyle */
export class DormAdminDto extends DormDto {
  @ApiProperty()
  isActive: boolean;

  @ApiProperty({ type: DormPersonDto, isArray: true })
  managers: DormPersonDto[];

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  pendingRevisionId: string | null;

  @ApiProperty({ format: 'date-time' })
  createdAt: string;

  @ApiProperty({ format: 'date-time' })
  updatedAt: string;
}

/** Güncelleme talebindeki ya da yurdun şu anki düzenlenebilir bilgileri */
export class DormEditableSnapshotDto {
  @ApiProperty()
  description: string;

  @ApiProperty({ type: String, nullable: true })
  phone: string | null;

  @ApiProperty({ type: String, nullable: true })
  email: string | null;

  @ApiProperty({ type: String, nullable: true })
  website: string | null;

  @ApiProperty({ type: String, isArray: true })
  amenities: string[];

  @ApiProperty({ type: String, nullable: true })
  priceNote: string | null;

  @ApiProperty({ type: Boolean, nullable: true })
  hasVacancy: boolean | null;

  @ApiProperty({ type: String, isArray: true })
  photos: string[];

  @ApiProperty({ type: DormRoomDto, isArray: true, description: 'Talepte id boş gelir' })
  rooms: DormRoomDto[];
}

export class DormRevisionDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  dormId: string;

  @ApiProperty()
  dormName: string;

  @ApiProperty({ enum: DORM_TYPES, enumName: 'DormType' })
  dormType: DormType;

  @ApiProperty({ enum: DORM_GENDERS, enumName: 'DormGender' })
  dormGender: DormGender;

  @ApiProperty({ enum: REVISION_STATUSES, enumName: 'DormRevisionStatus' })
  status: RevisionStatus;

  @ApiProperty({ type: DormEditableSnapshotDto, description: 'Önerilen bilgiler' })
  changes: DormEditableSnapshotDto;

  @ApiProperty({
    type: DormEditableSnapshotDto,
    description: 'Yurdun şu anki (onaylı) bilgileri — karşılaştırma için',
  })
  current: DormEditableSnapshotDto;

  @ApiProperty({ type: DormPersonDto, nullable: true })
  author: DormPersonDto | null;

  @ApiProperty({ type: String, nullable: true })
  rejectReason: string | null;

  @ApiProperty({ format: 'date-time' })
  createdAt: string;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  reviewedAt: string | null;
}

/** Yurt yetkilisinin "Yönettiğim yurtlar" listesi */
export class ManagedDormDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ enum: DORM_TYPES, enumName: 'DormType' })
  type: DormType;

  @ApiProperty({ enum: DORM_GENDERS, enumName: 'DormGender' })
  gender: DormGender;

  @ApiProperty({
    enum: REVISION_STATUSES,
    enumName: 'DormRevisionStatus',
    nullable: true,
    description: 'Son güncelleme talebinin durumu; hiç talep yoksa boş',
  })
  lastRevisionStatus: RevisionStatus | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  pricesUpdatedAt: string | null;
}

/** Yurt yetkilisinin güncelleme ekranı */
export class DormManageDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ enum: DORM_TYPES, enumName: 'DormType' })
  type: DormType;

  @ApiProperty({ enum: DORM_GENDERS, enumName: 'DormGender' })
  gender: DormGender;

  @ApiProperty({
    type: DormEditableSnapshotDto,
    description: 'Uygulamada görünen (onaylı) bilgiler',
  })
  current: DormEditableSnapshotDto;

  @ApiProperty({
    type: DormRevisionDto,
    nullable: true,
    description: 'Son talep; bekliyorsa form onun bilgileriyle açılır',
  })
  latestRevision: DormRevisionDto | null;
}
