import { plainToInstance } from 'class-transformer';
import { IsOptional, validateSync } from 'class-validator';
import { TrPhone } from './tr-phone.decorator.js';

class PhoneDto {
  @IsOptional()
  @TrPhone()
  phone?: string | null;
}

const check = (phone: unknown) => {
  const dto = plainToInstance(PhoneDto, { phone });
  return { value: dto.phone, errors: validateSync(dto).length };
};

describe('TrPhone', () => {
  it('geçerli numarayı okunur biçimde saklar', () => {
    expect(check('(0424) 237-00-00')).toEqual({ value: '0424 237 00 00', errors: 0 });
    expect(check('+90 532 418 27 64')).toEqual({ value: '0532 418 27 64', errors: 0 });
    expect(check('4441234')).toEqual({ value: '444 12 34', errors: 0 });
  });

  it('boş metin ve null alanı temizler; alan hiç gelmezse dokunmaz', () => {
    expect(check('   ')).toEqual({ value: null, errors: 0 });
    expect(check(null)).toEqual({ value: null, errors: 0 });
    expect(check(undefined)).toEqual({ value: undefined, errors: 0 });
  });

  it.each(['00000', '0000000', 'Girme', '0424 000 00 00', '05000000000', '12345'])(
    'uydurma numarayı reddeder: %s',
    (phone) => {
      expect(check(phone).errors).toBe(1);
    },
  );
});
