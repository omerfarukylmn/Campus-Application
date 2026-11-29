import { ApiProperty } from '@nestjs/swagger';
import { Matches } from 'class-validator';
import { EmailDto } from './email.dto.js';

/** E-posta doğrulama ve şifre sıfırlama kodu */
export class VerifyCodeDto extends EmailDto {
  @ApiProperty({ example: '481903', description: '6 haneli kod' })
  @Matches(/^\d{6}$/, { message: 'Kod 6 haneli olmalı' })
  code: string;
}
