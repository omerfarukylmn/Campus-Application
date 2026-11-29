import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @ApiProperty({ description: 'POST /auth/password/verify-code yanıtındaki resetToken' })
  @IsString()
  @MinLength(20)
  @MaxLength(200)
  resetToken: string;

  @ApiProperty({ example: 'yeniSifre2026' })
  @IsString()
  @MaxLength(72)
  newPassword: string;
}

export class ChangePasswordDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(72)
  currentPassword: string;

  @ApiProperty({ example: 'yeniSifre2026' })
  @IsString()
  @MaxLength(72)
  newPassword: string;
}
