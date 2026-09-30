import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { type ApiErrorBody, CommonErrorCode } from '@kampus/shared';
import type { Response } from 'express';
import { AppException } from '../errors/app.exception.js';

const STATUS_DEFAULTS: Record<number, { code: string; message: string }> = {
  [HttpStatus.BAD_REQUEST]: { code: CommonErrorCode.BAD_REQUEST, message: 'İstek geçersiz' },
  [HttpStatus.UNAUTHORIZED]: {
    code: CommonErrorCode.UNAUTHORIZED,
    message: 'Bu işlem için giriş yapmalısınız',
  },
  [HttpStatus.FORBIDDEN]: {
    code: CommonErrorCode.FORBIDDEN,
    message: 'Bu işlem için yetkiniz yok',
  },
  [HttpStatus.NOT_FOUND]: {
    code: CommonErrorCode.NOT_FOUND,
    message: 'Aranan kayıt veya adres bulunamadı',
  },
  [HttpStatus.CONFLICT]: { code: CommonErrorCode.CONFLICT, message: 'Kayıt çakışıyor' },
  [HttpStatus.TOO_MANY_REQUESTS]: {
    code: CommonErrorCode.RATE_LIMITED,
    message: 'Çok fazla istek gönderildi, biraz sonra tekrar deneyin',
  },
};

export function toErrorBody(exception: unknown): { status: number; body: ApiErrorBody } {
  if (exception instanceof AppException) {
    return {
      status: exception.getStatus(),
      body: {
        error: { code: exception.code, message: exception.message, details: exception.details },
      },
    };
  }

  if (exception instanceof HttpException) {
    const status = exception.getStatus();
    const fallback = STATUS_DEFAULTS[status] ?? {
      code: CommonErrorCode.BAD_REQUEST,
      message: exception.message,
    };
    return { status, body: { error: { ...fallback, details: [] } } };
  }

  return {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      error: {
        code: CommonErrorCode.INTERNAL_ERROR,
        message: 'Beklenmeyen bir hata oluştu',
        details: [],
      },
    },
  };
}

/** Her hatayı { error: { code, message, details } } şekline çeviren global filtre. Sahibi: Üye 2 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const { status, body } = toErrorBody(exception);
    if (status >= 500) {
      this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    }
    response.status(status).json(body);
  }
}
