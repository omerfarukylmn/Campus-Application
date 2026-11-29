import { ApiProperty } from '@nestjs/swagger';
import { Role } from '@kampus/shared';

export class TokensDto {
  @ApiProperty({ description: '15 dakika geçerli; Authorization: Bearer <accessToken>' })
  accessToken: string;

  @ApiProperty({ description: '30 gün geçerli; her kullanımda yenisi verilir' })
  refreshToken: string;
}

export class SessionUserDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'ayse.yilmaz@firat.edu.tr' })
  email: string;

  @ApiProperty({ example: 'Ayşe Yılmaz' })
  fullName: string;

  @ApiProperty({ enum: Role, isArray: true, enumName: 'Role' })
  roles: Role[];
}

/** Giriş ve e-posta doğrulama sonrası dönen oturum */
export class SessionDto extends TokensDto {
  @ApiProperty({ type: SessionUserDto })
  user: SessionUserDto;
}

/** Kod gönderildi; resendAvailableAt'e kadar yeni kod istenemez */
export class CodeSentDto {
  @ApiProperty({ example: 'ayse.yilmaz@firat.edu.tr' })
  email: string;

  @ApiProperty({ format: 'date-time' })
  resendAvailableAt: string;
}

export class ResetTokenDto {
  @ApiProperty({ description: '10 dakika geçerli, tek kullanımlık' })
  resetToken: string;
}
