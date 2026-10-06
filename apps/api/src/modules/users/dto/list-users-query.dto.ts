import { ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '@kampus/shared';
import { IsEnum, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/index.js';

export const USER_STATUSES = ['active', 'suspended', 'unverified'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export class ListUsersQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Ad veya e-postada arar', example: 'ayşe' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  search?: string;

  @ApiPropertyOptional({ enum: Role, enumName: 'Role' })
  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @ApiPropertyOptional({ enum: USER_STATUSES })
  @IsOptional()
  @IsIn(USER_STATUSES)
  status?: UserStatus;
}
