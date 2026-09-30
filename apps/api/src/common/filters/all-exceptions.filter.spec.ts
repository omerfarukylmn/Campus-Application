import { HttpStatus, NotFoundException } from '@nestjs/common';
import { CommonErrorCode } from '@kampus/shared';
import { AppException } from '../errors/app.exception.js';
import { toErrorBody } from './all-exceptions.filter.js';

describe('toErrorBody', () => {
  it('AppException kodunu ve mesajını korur', () => {
    const result = toErrorBody(
      new AppException('EVENT_NOT_FOUND', 'Etkinlik bulunamadı', HttpStatus.NOT_FOUND),
    );

    expect(result).toEqual({
      status: 404,
      body: { error: { code: 'EVENT_NOT_FOUND', message: 'Etkinlik bulunamadı', details: [] } },
    });
  });

  it('Nest HttpException hatalarını ortak koda çevirir', () => {
    const result = toErrorBody(new NotFoundException());

    expect(result.status).toBe(404);
    expect(result.body.error.code).toBe(CommonErrorCode.NOT_FOUND);
  });

  it('bilinmeyen hatayı iç ayrıntı sızdırmadan 500 yapar', () => {
    const result = toErrorBody(new Error('veritabanı şifresi yanlış'));

    expect(result.status).toBe(500);
    expect(result.body.error.message).not.toContain('şifre');
  });
});
