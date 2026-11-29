import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'ayse.yilmaz@firat.edu.tr' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsEmail()
  @MaxLength(120)
  email: string;

  @ApiProperty({ example: 'kampus2026' })
  @IsString()
  @MinLength(1)
  @MaxLength(72)
  password: string;
}
