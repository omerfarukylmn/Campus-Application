import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

/**
 * Şifre özeti: Node'un yerleşik scrypt'i (ek kütüphane yok). Sahibi: Üye 2
 * Biçim: scrypt$N$r$p$tuz$özet (base64). Parametreler değişirse eski özetler okunmaya devam eder.
 * Seed betiği de bunu kullanır; Nest'e bağlı değildir.
 */
const N = 16384;
const R = 8;
const P = 1;
const KEY_LENGTH = 64;

function derive(password: string, salt: Buffer, n: number, r: number, p: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password.normalize('NFKC'), salt, KEY_LENGTH, { N: n, r, p }, (error, key) =>
      error ? reject(error) : resolve(key),
    );
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt, N, R, P);
  return ['scrypt', N, R, P, salt.toString('base64'), key.toString('base64')].join('$');
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, n, r, p, salt, hash] = stored.split('$');
  if (scheme !== 'scrypt' || !n || !r || !p || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'base64');
  const actual = await derive(
    password,
    Buffer.from(salt, 'base64'),
    Number(n),
    Number(r),
    Number(p),
  );
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

let dummyHash: Promise<string> | null = null;

/**
 * Kayıtlı olmayan e-postayla girişte de aynı süre harcansın diye sahte bir özetle karşılaştırır;
 * böylece yanıt süresinden hesabın var olup olmadığı anlaşılamaz.
 */
export async function burnPasswordCheck(password: string): Promise<void> {
  dummyHash ??= hashPassword('kampus-sahte-sifre-1');
  await verifyPassword(password, await dummyHash);
}
