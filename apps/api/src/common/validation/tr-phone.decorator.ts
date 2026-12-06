import { applyDecorators } from '@nestjs/common';
import { formatTrPhone, normalizeTrPhone } from '@kampus/shared';
import { Transform } from 'class-transformer';
import { ValidateBy, ValidateIf } from 'class-validator';

/**
 * Türkiye telefon numarası alanı (cep, sabit hat, 0850/0800, 444) — Sahibi: Üye 2
 * Boş metin null olur. Geçerli numara "0424 237 00 00" biçiminde saklanır; "00000", harf ya da
 * olmayan alan/operatör kodu 400 VALIDATION_FAILED döner (kurallar: packages/shared → phone.ts).
 * Kullanım: `@IsOptional() @TrPhone() phone?: string | null;`
 */
export function TrPhone(): PropertyDecorator {
  return applyDecorators(
    Transform(({ value }: { value: unknown }) => {
      if (typeof value !== 'string') return value;
      const trimmed = value.trim();
      if (!trimmed) return null;
      const national = normalizeTrPhone(trimmed);
      return national ? formatTrPhone(national) : trimmed;
    }),
    ValidateIf((_, value) => value !== null && value !== undefined),
    ValidateBy({
      name: 'isTrPhone',
      validator: {
        validate: (value: unknown) => typeof value === 'string' && normalizeTrPhone(value) !== null,
        defaultMessage: () =>
          'Geçerli bir telefon numarası yaz (ör. 0424 237 00 00 ya da 0532 418 27 64)',
      },
    }),
  );
}
