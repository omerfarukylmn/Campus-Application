import { ApiProperty } from '@nestjs/swagger';
import { Role } from '@kampus/shared';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsEnum, IsString, Length } from 'class-validator';

export class SetRolesDto {
  @ApiProperty({ enum: Role, isArray: true, enumName: 'Role', example: ['STUDENT'] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(6)
  @IsEnum(Role, { each: true })
  roles: Role[];
}

export class SuspendUserDto {
  @ApiProperty({ example: 'Topluluk kurallarını tekrar tekrar ihlal' })
  @IsString()
  @Length(5, 300)
  reason: string;
}
