import { describe, expect, it } from 'vitest';
import {
  isStudentEmail,
  isUniversityEmail,
  isValidPassword,
  normalizeEmail,
  passwordStrength,
  registrationRoleOf,
  toLoginEmail,
} from './auth.js';

describe('registrationRoleOf', () => {
  it('numaralı adres öğrenci, isimli adres personel olur', () => {
    expect(isStudentEmail('220260007@firat.edu.tr')).toBe(true);
    expect(isStudentEmail(' 220260007@FIRAT.edu.tr ')).toBe(true);
    expect(isStudentEmail('ayse.yilmaz@firat.edu.tr')).toBe(false);
    expect(isStudentEmail('asengur@firat.edu.tr')).toBe(false);
    expect(isStudentEmail('22026a007@firat.edu.tr')).toBe(false);
    expect(registrationRoleOf('220260007@firat.edu.tr')).toBe('STUDENT');
    expect(registrationRoleOf('ayse.yilmaz@firat.edu.tr')).toBe('STAFF');
  });
});

describe('isUniversityEmail', () => {
  it('yalnızca @firat.edu.tr adreslerini kabul eder', () => {
    expect(isUniversityEmail('ayse.yilmaz@firat.edu.tr')).toBe(true);
    expect(isUniversityEmail('220260007@firat.edu.tr')).toBe(true);
    expect(isUniversityEmail('  Ayse.Yilmaz@FIRAT.edu.tr ')).toBe(true);
    expect(isUniversityEmail('ayse@gmail.com')).toBe(false);
    expect(isUniversityEmail('ayse@ogr.firat.edu.tr.evil.com')).toBe(false);
    expect(isUniversityEmail('ayse@sahte-firat.edu.tr')).toBe(false);
    expect(isUniversityEmail('@firat.edu.tr')).toBe(false);
    expect(isUniversityEmail('ay se@firat.edu.tr')).toBe(false);
  });

  it('e-postayı küçük harfe çevirip boşlukları atar', () => {
    expect(normalizeEmail(' Ayse@Firat.EDU.tr ')).toBe('ayse@firat.edu.tr');
  });

  it('girişte yalnızca kullanıcı adı yazılırsa alan adını ekler', () => {
    expect(toLoginEmail(' OmerFarukYelman ')).toBe('omerfarukyelman@firat.edu.tr');
    expect(toLoginEmail('ayse.yilmaz@firat.edu.tr')).toBe('ayse.yilmaz@firat.edu.tr');
    expect(toLoginEmail('ayse@gmail.com')).toBe('ayse@gmail.com');
  });
});

describe('şifre kuralları', () => {
  it('en az 8 karakter, bir harf ve bir rakam ister', () => {
    expect(isValidPassword('kampus12')).toBe(true);
    expect(isValidPassword('kampüs12')).toBe(true);
    expect(isValidPassword('kampus')).toBe(false);
    expect(isValidPassword('12345678')).toBe(false);
    expect(isValidPassword('abcdefgh')).toBe(false);
  });

  it('güç puanı uzunluk, büyük/küçük harf ve sembolle artar', () => {
    expect(passwordStrength('kısa1')).toBe(0);
    expect(passwordStrength('kampus12')).toBe(1);
    expect(passwordStrength('Kampus12')).toBe(2);
    expect(passwordStrength('Kampus2026!uzun')).toBe(4);
  });
});
