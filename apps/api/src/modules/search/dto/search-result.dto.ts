import { ApiProperty } from '@nestjs/swagger';
import { SEARCH_TYPES, type SearchType } from '@kampus/shared';

export class SearchHitDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ example: 'Güz dönemi final sınav programı açıklandı' })
  title: string;

  @ApiProperty({ example: 'Öğrenci İşleri · 21 Kas 2026' })
  subtitle: string;

  @ApiProperty({ type: String, nullable: true, example: '/announcements/6f1c2c1e-…' })
  route: string | null;

  @ApiProperty({ type: String, nullable: true, example: null })
  url: string | null;

  @ApiProperty({ type: String, nullable: true })
  imageUrl: string | null;
}

export class SearchGroupDto {
  @ApiProperty({ enum: SEARCH_TYPES, enumName: 'SearchType' })
  type: SearchType;

  @ApiProperty({ example: 12, description: 'Bu türde toplam eşleşme' })
  total: number;

  @ApiProperty({ type: SearchHitDto, isArray: true })
  items: SearchHitDto[];
}

export class SearchResultDto {
  @ApiProperty({ example: 'final' })
  query: string;

  @ApiProperty({ type: SearchGroupDto, isArray: true, description: 'Yalnızca sonucu olan gruplar' })
  groups: SearchGroupDto[];
}
