import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  DISH_CATEGORIES,
  type DishCategory,
  ISO_DATE_PATTERN,
  type IsoDate,
  MENU_RULES,
} from '@kampus/shared';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/index.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class ListDishesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Adında ara' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(60)
  search?: string;

  @ApiPropertyOptional({ enum: DISH_CATEGORIES, enumName: 'DishCategory' })
  @IsOptional()
  @IsIn(DISH_CATEGORIES)
  category?: DishCategory;
}

export class CreateDishDto {
  @ApiProperty({ minLength: MENU_RULES.DISH_NAME_MIN, maxLength: MENU_RULES.DISH_NAME_MAX })
  @Transform(trim)
  @IsString()
  @Length(MENU_RULES.DISH_NAME_MIN, MENU_RULES.DISH_NAME_MAX)
  name: string;

  @ApiProperty({ enum: DISH_CATEGORIES, enumName: 'DishCategory' })
  @IsIn(DISH_CATEGORIES)
  category: DishCategory;

  @ApiPropertyOptional({ type: Number, nullable: true, maximum: MENU_RULES.CALORIES_MAX })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MENU_RULES.CALORIES_MAX)
  calories?: number | null;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isVegetarian?: boolean;
}

export class UpdateDishDto extends PartialType(CreateDishDto) {}

export class DishAdminDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ enum: DISH_CATEGORIES, enumName: 'DishCategory' })
  category: DishCategory;

  @ApiProperty({ type: Number, nullable: true })
  calories: number | null;

  @ApiProperty()
  isVegetarian: boolean;

  @ApiProperty({ description: 'Kaç öğünde çıktı' })
  servedCount: number;

  @ApiProperty({ type: Number, nullable: true })
  average: number | null;

  @ApiProperty()
  ratingCount: number;
}

/** Bir günün menüsü: öğünlerdeki yemekler sırayla; kapalıysa gerekçe */
export class SaveMenuDayDto {
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: MENU_RULES.CLOSED_REASON_MAX,
    description: 'Doluysa o gün yemekhane kapalı (öğünler silinir)',
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @Transform(trim)
  @IsString()
  @Length(2, MENU_RULES.CLOSED_REASON_MAX)
  closedReason?: string | null;

  @ApiProperty({ type: [String], description: 'Öğle yemekleri (sırayla); boşsa öğle yok' })
  @IsArray()
  @ArrayMaxSize(MENU_RULES.DISHES_PER_MEAL_MAX)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  lunch: string[];

  @ApiProperty({ type: [String], description: 'Akşam yemekleri (sırayla); boşsa akşam yok' })
  @IsArray()
  @ArrayMaxSize(MENU_RULES.DISHES_PER_MEAL_MAX)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  dinner: string[];
}

export class CopyWeekDto {
  @ApiProperty({ example: '2026-11-16', description: 'Kopyalanacak haftanın herhangi bir günü' })
  @Matches(ISO_DATE_PATTERN)
  from: IsoDate;

  @ApiProperty({ example: '2026-11-23', description: 'Hedef haftanın herhangi bir günü' })
  @Matches(ISO_DATE_PATTERN)
  to: IsoDate;
}

export class ImportMenuDto {
  @ApiProperty({
    description:
      'Her satır: tarih;öğün;yemek1;yemek2;… (tarih 2026-11-23 veya 23.11.2026, öğün Öğle/Akşam)',
    example: '2026-11-23;Öğle;Mercimek çorbası;Etli kuru fasulye;Pirinç pilavı;Ayran',
  })
  @IsString()
  @MaxLength(100_000)
  csv: string;
}

export class ImportResultDto {
  @ApiProperty({ example: 20 })
  meals: number;

  @ApiProperty({ example: 10 })
  days: number;

  @ApiProperty({ type: [String], description: 'Katalogda olmadığı için yeni eklenen yemekler' })
  createdDishes: string[];
}

/** Sitedeki haftalık menünün bir günü */
export class MenuSyncDayDto {
  @ApiProperty({ example: '2026-10-20' })
  date: string;

  @ApiProperty({ description: 'Bu günün menüsü değişti mi (aynıysa yeniden yazılmaz)' })
  changed: boolean;

  @ApiProperty({ type: [String], example: ['Yayla çorbası', 'Orman kebap'] })
  dishes: string[];
}

export class MenuSyncResultDto {
  @ApiProperty({
    example: '2026-10-20',
    description: 'Özetlenen gün: bugün sitedeyse bugün, değilse sitedeki ilk gün',
  })
  date: string;

  @ApiProperty({ example: 'https://unievi.firat.edu.tr/tr' })
  source: string;

  @ApiProperty({ description: 'Menü değişti mi (aynıysa yeniden yazılmaz)' })
  changed: boolean;

  @ApiProperty({ type: [String], example: ['Mercimek çorbası', 'Biber dolması'] })
  dishes: string[];

  @ApiProperty({ type: [String], description: 'Katalogda olmadığı için yeni eklenen yemekler' })
  createdDishes: string[];

  @ApiProperty({ type: [MenuSyncDayDto], description: 'Sitedeki bütün günler (haftalık menü)' })
  days: MenuSyncDayDto[];
}

export class MenuSettingsDto {
  @ApiProperty({ example: 4500 })
  studentPriceKurus: number;

  @ApiProperty({ example: 9000 })
  staffPriceKurus: number;

  @ApiProperty({ example: '11:30–14:00' })
  lunchHours: string;

  @ApiProperty({ example: '16:30–19:00' })
  dinnerHours: string;
}

const HOURS = /^\d{2}:\d{2}[–-]\d{2}:\d{2}$/;

export class UpdateMenuSettingsDto {
  @ApiProperty({ example: 4500 })
  @IsInt()
  @Min(0)
  @Max(100_000)
  studentPriceKurus: number;

  @ApiProperty({ example: 9000 })
  @IsInt()
  @Min(0)
  @Max(100_000)
  staffPriceKurus: number;

  @ApiProperty({ example: '11:30–14:00' })
  @Transform(trim)
  @Matches(HOURS, { message: 'Saat aralığı 11:30–14:00 biçiminde olmalı' })
  lunchHours: string;

  @ApiProperty({ example: '16:30–19:00' })
  @Transform(trim)
  @Matches(HOURS, { message: 'Saat aralığı 16:30–19:00 biçiminde olmalı' })
  dinnerHours: string;
}
