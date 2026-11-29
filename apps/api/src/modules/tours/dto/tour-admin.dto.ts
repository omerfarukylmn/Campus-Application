import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { TOUR_RULES } from '@kampus/shared';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/index.js';
import { PlaceSummaryDto } from '../../places/dto/place.dto.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class AdminListToursQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Başlıkta ara' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(60)
  search?: string;
}

export class TourStopInputDto {
  @ApiProperty({ format: 'uuid', description: 'Harita noktası' })
  @IsUUID()
  placeId: string;

  @ApiPropertyOptional({ maxLength: TOUR_RULES.STOP_NOTE_MAX })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(TOUR_RULES.STOP_NOTE_MAX)
  note?: string;
}

export class CreateTourDto {
  @ApiProperty({ minLength: TOUR_RULES.TITLE_MIN, maxLength: TOUR_RULES.TITLE_MAX })
  @Transform(trim)
  @IsString()
  @Length(TOUR_RULES.TITLE_MIN, TOUR_RULES.TITLE_MAX)
  title: string;

  @ApiPropertyOptional({ maxLength: TOUR_RULES.SUMMARY_MAX })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(TOUR_RULES.SUMMARY_MAX)
  summary?: string;

  @ApiPropertyOptional({ maxLength: TOUR_RULES.DESCRIPTION_MAX })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(TOUR_RULES.DESCRIPTION_MAX)
  description?: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsUrl({ require_protocol: true, protocols: ['https'] })
  coverUrl?: string | null;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    minimum: 5,
    maximum: 600,
    description: 'Boşsa hesaplanır',
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(5)
  @Max(600)
  durationMinutes?: number | null;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional({ default: false, description: 'Yayımlamak için en az 2 aktif durak' })
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000)
  sortOrder?: number;

  @ApiPropertyOptional({
    type: [TourStopInputDto],
    maxItems: TOUR_RULES.STOPS_MAX,
    description: 'Sırayla duraklar; verilirse eskilerin yerine geçer',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(TOUR_RULES.STOPS_MAX)
  @ValidateNested({ each: true })
  @Type(() => TourStopInputDto)
  stops?: TourStopInputDto[];
}

export class UpdateTourDto extends PartialType(CreateTourDto) {}

export class TourAdminStopDto {
  @ApiProperty()
  position: number;

  @ApiProperty()
  note: string;

  @ApiProperty({ type: PlaceSummaryDto })
  place: PlaceSummaryDto;

  @ApiProperty({ description: 'Mekan pasife alındıysa uygulamada bu durak atlanır' })
  placeActive: boolean;
}

export class TourAdminDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  summary: string;

  @ApiProperty()
  description: string;

  @ApiProperty({ type: String, nullable: true })
  coverUrl: string | null;

  @ApiProperty({ type: Number, nullable: true, description: 'Elle girilen süre' })
  durationMinutes: number | null;

  @ApiProperty({ description: 'Uygulamada görünen süre (girilen ya da hesaplanan)' })
  effectiveMinutes: number;

  @ApiProperty()
  distanceMeters: number;

  @ApiProperty()
  isFeatured: boolean;

  @ApiProperty()
  isPublished: boolean;

  @ApiProperty()
  sortOrder: number;

  @ApiProperty({ type: [TourAdminStopDto] })
  stops: TourAdminStopDto[];

  @ApiProperty()
  updatedAt: string;
}
