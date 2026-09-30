import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Uygulamadaki tüm bilinçli hatalar bununla fırlatılır:
 *   throw new AppException(EventsErrorCode.EVENT_NOT_FOUND, 'Etkinlik bulunamadı', HttpStatus.NOT_FOUND);
 * Mesaj Türkçe ve kullanıcıya gösterilebilir olmalı. AllExceptionsFilter bunu
 * { error: { code, message, details } } şekline çevirir.
 */
export class AppException extends HttpException {
  readonly code: string;
  readonly details: unknown[];

  constructor(
    code: string,
    message: string,
    status: HttpStatus = HttpStatus.BAD_REQUEST,
    details: unknown[] = [],
  ) {
    super({ code, message, details }, status);
    this.code = code;
    this.details = details;
  }
}
