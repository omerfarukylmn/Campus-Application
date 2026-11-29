import { Global, HttpStatus, Module, ValidationPipe, type ValidationError } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { CommonErrorCode } from '@kampus/shared';
import { AuditService } from './audit/audit.service.js';
import { AppException } from './errors/app.exception.js';
import { AllExceptionsFilter } from './filters/all-exceptions.filter.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { UserLifecycleService } from './lifecycle/user-lifecycle.service.js';
import { MailService } from './mail/mail.service.js';
import { ContentModerationService } from './moderation/content-moderation.service.js';
import { RolesGuard } from './guards/roles.guard.js';
import { ResponseInterceptor } from './interceptors/response.interceptor.js';

function toValidationDetails(errors: ValidationError[]): unknown[] {
  return errors.map((error) => ({
    field: error.property,
    errors: Object.values(error.constraints ?? {}),
  }));
}

/**
 * Tüm uygulamaya uygulanan altyapı: doğrulama, JWT + rol kontrolü, yanıt zarfı, hata biçimi, audit log, e-posta,
 * küfür/hakaret denetimi (ContentModerationService).
 * Sahibi: Üye 2. Modüller bu dosyayı değiştirmez; buradaki parçaları kullanır.
 */
@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        signOptions: { expiresIn: config.get<string>('JWT_ACCESS_TTL', '15m') as '15m' },
      }),
    }),
  ],
  providers: [
    AuditService,
    MailService,
    UserLifecycleService,
    ContentModerationService,
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        exceptionFactory: (errors) =>
          new AppException(
            CommonErrorCode.VALIDATION_FAILED,
            'Gönderilen bilgiler geçersiz',
            HttpStatus.BAD_REQUEST,
            toValidationDetails(errors),
          ),
      }),
    },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
  exports: [AuditService, MailService, UserLifecycleService, ContentModerationService, JwtModule],
})
export class CommonModule {}
