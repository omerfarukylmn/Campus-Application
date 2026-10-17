import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  DISH_CATEGORIES,
  type DishCategory,
  ISO_DATE_PATTERN,
  type IsoDate,
  MEAL_TYPES,
  type MealType,
} from '@kampus/shared';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, Matches } from 'class-validator';

const DAY_STATUSES = ['OPEN', 'CLOSED', 'NOT_PUBLISHED'] as const;
export const MENU_SOURCES = ['MANUAL', 'UNIEVI'] as const;
export type MenuSource = (typeof MENU_SOURCES)[number];
export type MenuDayStatus = (typeof DAY_STATUSES)[number];

export class WeekQueryDto {
  @ApiPropertyOptional({
    example: '2026-11-23',
    description: 'Haftanın herhangi bir günü (İstanbul); boşsa bu hafta',
  })
  @IsOptional()
  @Matches(ISO_DATE_PATTERN, { message: 'Tarih YYYY-AA-GG biçiminde olmalı' })
  date?: IsoDate;

  @ApiPropertyOptional({
    description:
      'Çekip yenileme: bu haftaysa Üniversite Evi sitesi hemen okunur (en fazla 2 dakikada bir)',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => value === true || value === 'true' || value === '1')
  @IsBoolean()
  refresh?: boolean;
}

export class DateParamDto {
  @ApiProperty({ example: '2026-11-23' })
  @Matches(ISO_DATE_PATTERN, { message: 'Tarih YYYY-AA-GG biçiminde olmalı' })
  date: IsoDate;
}

export class MenuDishDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Etli kuru fasulye' })
  name: string;

  @ApiProperty({ enum: DISH_CATEGORIES, enumName: 'DishCategory' })
  category: DishCategory;

  @ApiProperty({ type: Number, nullable: true, example: 410 })
  calories: number | null;

  @ApiProperty()
  isVegetarian: boolean;

  @ApiProperty({ type: Number, nullable: true, example: 4.6, description: 'Puan yoksa boş' })
  average: number | null;

  @ApiProperty({ example: 64 })
  ratingCount: number;
}

export class MenuMealDto {
  @ApiProperty({ enum: MEAL_TYPES, enumName: 'MealType' })
  type: MealType;

  @ApiProperty({ example: '11:30–14:00' })
  hours: string;

  @ApiProperty({ example: 980, description: 'Bilinen kalorilerin toplamı' })
  totalCalories: number;

  @ApiProperty({ type: [MenuDishDto] })
  items: MenuDishDto[];
}

export class MenuDayDto {
  @ApiProperty({ example: '2026-11-23' })
  date: IsoDate;

  @ApiProperty({ description: '1 pazartesi … 7 pazar', example: 1 })
  weekday: number;

  @ApiProperty()
  isToday: boolean;

  @ApiProperty({
    enum: DAY_STATUSES,
    enumName: 'MenuDayStatus',
    description: 'OPEN: yemek var · CLOSED: tatil/hafta sonu · NOT_PUBLISHED: menü henüz girilmedi',
  })
  status: MenuDayStatus;

  @ApiProperty({ type: String, nullable: true, example: 'Cumhuriyet Bayramı' })
  closedReason: string | null;

  @ApiProperty({ type: [MenuMealDto] })
  meals: MenuMealDto[];

  @ApiProperty({
    enum: MENU_SOURCES,
    enumName: 'MenuSource',
    nullable: true,
    description:
      'UNIEVI: Üniversite Evi sitesindeki "Günün Menüsü"nden okundu · MANUAL: panelden girildi · menü yoksa boş',
  })
  source: MenuSource | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'Üniversite Evi sitesinde en son kontrol edildiği an',
  })
  syncedAt: string | null;
}

export class MenuWeekDto {
  @ApiProperty({ example: '2026-11-23', description: 'Pazartesi' })
  weekStart: IsoDate;

  @ApiProperty({ example: 4500 })
  studentPriceKurus: number;

  @ApiProperty({ example: 9000 })
  staffPriceKurus: number;

  @ApiProperty({ type: [MenuDayDto], description: 'Pazartesiden pazara 7 gün' })
  days: MenuDayDto[];

  @ApiProperty({
    example: 'https://unievi.firat.edu.tr/tr',
    description: 'Menünün okunduğu Üniversite Evi sayfası',
  })
  sourceUrl: string;
}

export class ServedOnDto {
  @ApiProperty({ example: '2026-11-23' })
  date: IsoDate;

  @ApiProperty({ enum: MEAL_TYPES, enumName: 'MealType' })
  type: MealType;
}

export class DishDto {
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

  @ApiProperty({ type: ServedOnDto, nullable: true, description: 'Bugün veya daha önce' })
  lastServed: ServedOnDto | null;

  @ApiProperty({ type: ServedOnDto, nullable: true, description: 'Bugünden sonra ilk' })
  nextServed: ServedOnDto | null;
}
