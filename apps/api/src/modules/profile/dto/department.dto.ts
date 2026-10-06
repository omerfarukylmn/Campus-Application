import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString, Length, Min } from 'class-validator';
import type { Department } from '../../../generated/prisma/client.js';

export class DepartmentDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Bilgisayar Mühendisliği' })
  name: string;

  @ApiProperty({ example: 'Mühendislik Fakültesi' })
  faculty: string;

  @ApiProperty({ example: 0 })
  sortOrder: number;

  @ApiProperty()
  isActive: boolean;
}

export function toDepartmentDto(department: Department): DepartmentDto {
  return {
    id: department.id,
    name: department.name,
    faculty: department.faculty,
    sortOrder: department.sortOrder,
    isActive: department.isActive,
  };
}

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateDepartmentDto {
  @ApiProperty({ example: 'Yazılım Mühendisliği' })
  @Transform(trim)
  @IsString()
  @Length(2, 100)
  name: string;

  @ApiProperty({ example: 'Teknoloji Fakültesi' })
  @Transform(trim)
  @IsString()
  @Length(2, 100)
  faculty: string;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateDepartmentDto extends PartialType(CreateDepartmentDto) {}
