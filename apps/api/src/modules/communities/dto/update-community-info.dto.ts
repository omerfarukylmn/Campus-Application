import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Length, Matches } from 'class-validator';

/** Topluluk yöneticisinin uygulamadan değiştirebildiği bilgiler (ad ve kategori paneldedir) */
export class UpdateCommunityInfoDto {
  @ApiPropertyOptional({ minLength: 20, maxLength: 1000 })
  @IsOptional()
  @IsString()
  @Length(20, 1000)
  description?: string;

  @ApiPropertyOptional({ type: String, nullable: true, example: 'ieeefirat' })
  @IsOptional()
  @Matches(/^[a-zA-Z0-9._]{1,30}$/, {
    message: 'Instagram kullanıcı adı geçersiz (@ olmadan yazın)',
  })
  instagram?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, example: 'ieee@firat.edu.tr' })
  @IsOptional()
  @IsEmail({}, { message: 'E-posta adresi geçersiz' })
  contactEmail?: string | null;
}
