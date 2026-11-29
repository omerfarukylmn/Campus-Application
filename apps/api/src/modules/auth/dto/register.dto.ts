import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AUTH_RULES, CLASS_YEARS, type ClassYear } from '@kampus/shared';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  MaxLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class RegisterDto {
  @ApiProperty({ example: 'Ayşe Yılmaz' })
  @Transform(trim)
  @IsString()
  @Length(AUTH_RULES.FULL_NAME_MIN_LENGTH, AUTH_RULES.FULL_NAME_MAX_LENGTH)
  fullName: string;

  @ApiProperty({
    example: '220260007@firat.edu.tr',
    description:
      'Yalnızca @firat.edu.tr. Numaralı adres (öğrenci no) öğrenci, isimli adres (ad.soyad) personel hesabı açar.',
  })
  @Transform(trim)
  @IsEmail()
  @MaxLength(120)
  email: string;

  @ApiProperty({ example: 'kampus2026', description: 'En az 8 karakter, bir harf ve bir rakam' })
  @IsString()
  @MaxLength(AUTH_RULES.PASSWORD_MAX_LENGTH)
  password: string;

  @ApiPropertyOptional({ format: 'uuid', description: 'GET /profile/departments listesinden' })
  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @ApiPropertyOptional({
    enum: CLASS_YEARS,
    example: 'YEAR_3',
    description: 'Yalnızca öğrencide; personel hesabında yok sayılır',
  })
  @IsOptional()
  @IsIn(CLASS_YEARS)
  classYear?: ClassYear;

  @ApiProperty({ description: 'KVKK aydınlatma metni onayı; true olmalı' })
  @IsBoolean()
  kvkkAccepted: boolean;
}
