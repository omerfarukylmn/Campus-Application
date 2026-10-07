import { ApiProperty } from '@nestjs/swagger';
import { PlaceSummaryDto } from '../../places/dto/place.dto.js';

/** Tur listesindeki kart */
export class TourSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'İlk gün turu' })
  title: string;

  @ApiProperty({ example: 'Yeni gelenler için olmazsa olmazlar' })
  summary: string;

  @ApiProperty({ type: String, nullable: true })
  coverUrl: string | null;

  @ApiProperty({ description: '"Önerilen" rozeti' })
  isFeatured: boolean;

  @ApiProperty({ example: 6 })
  stopCount: number;

  @ApiProperty({ description: 'Duraklar arası kuş uçuşu toplam (metre)', example: 2100 })
  distanceMeters: number;

  @ApiProperty({
    description: 'Girilen süre; yoksa yürüme + durak başına birkaç dakika',
    example: 35,
  })
  durationMinutes: number;
}

export class TourStopDto {
  @ApiProperty({ example: 1 })
  position: number;

  @ApiProperty({ example: 'Öğrenci İşleri zemin katta, sağ koridorda.' })
  note: string;

  @ApiProperty({ type: PlaceSummaryDto })
  place: PlaceSummaryDto;
}

export class TourDto extends TourSummaryDto {
  @ApiProperty()
  description: string;

  @ApiProperty({ type: [TourStopDto] })
  stops: TourStopDto[];
}
