import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, MaxLength } from 'class-validator';

/** Kodu yeniden gönder ve şifremi unuttum istekleri */
export class EmailDto {
  @ApiProperty({ example: 'ayse.yilmaz@firat.edu.tr' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsEmail()
  @MaxLength(120)
  email: string;
}
