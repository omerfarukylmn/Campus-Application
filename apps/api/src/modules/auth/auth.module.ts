import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { EmailCodeService } from './email-code.service.js';
import { TokenService } from './token.service.js';

/**
 * auth modülü — Sahibi: Üye 2
 * Kayıt, giriş, e-posta doğrulama, token yenileme, şifre sıfırlama.
 * TokenService dışa açıktır: users (askıya alma) ve profile (hesap silme) oturumları kapatmak için kullanır.
 */
@Module({
  controllers: [AuthController],
  providers: [AuthService, EmailCodeService, TokenService],
  exports: [TokenService],
})
export class AuthModule {}
