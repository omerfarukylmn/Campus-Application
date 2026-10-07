import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

export class CreateLinkDto {
  @ApiProperty({ example: 'OBS', minLength: 2, maxLength: 60 })
  @IsString()
  @Length(2, 60)
  title: string;

  @ApiProperty({ example: 'https://obs.firat.edu.tr' })
  @IsUrl({ require_protocol: true })
  url: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: "iPhone'da açılacak adres (App Store sayfası). null gönderilirse silinir.",
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsUrl({ require_protocol: true })
  iosUrl?: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: "Android'de açılacak adres (Google Play sayfası). null gönderilirse silinir.",
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsUrl({ require_protocol: true })
  androidUrl?: string | null;

  @ApiPropertyOptional({ example: 'school', maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  icon?: string;

  @ApiPropertyOptional({ example: 0, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
