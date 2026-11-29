import { Body, Controller, Headers, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiDataResponse, type AuthUser, CurrentUser, Public } from '../../common/index.js';
import { AuthService } from './auth.service.js';
import { EmailDto } from './dto/email.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { ChangePasswordDto, ResetPasswordDto } from './dto/reset-password.dto.js';
import { CodeSentDto, ResetTokenDto, SessionDto, TokensDto } from './dto/session.dto.js';
import { VerifyCodeDto } from './dto/verify-code.dto.js';

/**
 * Giriş ve kayıt — Sahibi: Üye 2
 * Akış: register → (e-postadaki kod) verify-email → oturum. Şifre: forgot → verify-code → reset.
 */
@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Kayıt ol (@firat.edu.tr); e-postaya doğrulama kodu gider' })
  @ApiDataResponse(CodeSentDto, { status: HttpStatus.CREATED })
  register(@Body() dto: RegisterDto): Promise<CodeSentDto> {
    return this.auth.register(dto);
  }

  @Public()
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'E-postadaki kodu doğrula ve oturum aç' })
  @ApiDataResponse(SessionDto)
  verifyEmail(
    @Body() dto: VerifyCodeDto,
    @Headers('user-agent') userAgent?: string,
  ): Promise<SessionDto> {
    return this.auth.verifyEmail(dto, userAgent);
  }

  @Public()
  @Post('verify-email/resend')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Doğrulama kodunu yeniden gönder (60 saniyede bir)' })
  @ApiDataResponse(CodeSentDto)
  resendVerification(@Body() dto: EmailDto): Promise<CodeSentDto> {
    return this.auth.resendVerification(dto);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'E-posta ve şifreyle giriş' })
  @ApiDataResponse(SessionDto)
  login(@Body() dto: LoginDto, @Headers('user-agent') userAgent?: string): Promise<SessionDto> {
    return this.auth.login(dto, userAgent);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Yenileme anahtarıyla yeni erişim anahtarı al' })
  @ApiDataResponse(TokensDto)
  refresh(
    @Body() dto: RefreshTokenDto,
    @Headers('user-agent') userAgent?: string,
  ): Promise<TokensDto> {
    return this.auth.refresh(dto.refreshToken, userAgent);
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Bu cihazdaki oturumu kapat' })
  @ApiNoContentResponse()
  logout(@Body() dto: RefreshTokenDto): Promise<void> {
    return this.auth.logout(dto.refreshToken);
  }

  @Public()
  @Post('password/forgot')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Şifre sıfırlama kodu gönder' })
  @ApiDataResponse(CodeSentDto)
  forgotPassword(@Body() dto: EmailDto): Promise<CodeSentDto> {
    return this.auth.forgotPassword(dto);
  }

  @Public()
  @Post('password/verify-code')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Sıfırlama kodunu doğrula; yeni şifre için anahtar al' })
  @ApiDataResponse(ResetTokenDto)
  verifyResetCode(@Body() dto: VerifyCodeDto): Promise<ResetTokenDto> {
    return this.auth.verifyResetCode(dto);
  }

  @Public()
  @Post('password/reset')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Yeni şifreyi kaydet; tüm cihazlardan çıkış yapılır' })
  @ApiNoContentResponse()
  resetPassword(@Body() dto: ResetPasswordDto): Promise<void> {
    return this.auth.resetPassword(dto);
  }

  @Post('password/change')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Şifreyi değiştir (giriş yapmış kullanıcı); diğer cihazlardan çıkılır' })
  @ApiDataResponse(TokensDto)
  changePassword(
    @Body() dto: ChangePasswordDto,
    @CurrentUser() user: AuthUser,
    @Headers('user-agent') userAgent?: string,
  ): Promise<TokensDto> {
    return this.auth.changePassword(user.id, dto, userAgent);
  }
}
