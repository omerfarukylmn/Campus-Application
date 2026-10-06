import { ApiProperty } from '@nestjs/swagger';
import { Equals } from 'class-validator';

export class DeleteAccountDto {
  @ApiProperty({ description: '"Anladım, hesabımı silmek istiyorum" onayı; true olmalı' })
  @Equals(true, { message: 'Hesap silme onayı gerekli' })
  confirm: boolean;
}
