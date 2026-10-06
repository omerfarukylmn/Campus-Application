import { hashPassword, verifyPassword } from './password.js';

describe('şifre özeti', () => {
  it('doğru şifreyi kabul eder, yanlışı reddeder', async () => {
    const hash = await hashPassword('kampus2026');
    expect(hash.startsWith('scrypt$')).toBe(true);
    expect(await verifyPassword('kampus2026', hash)).toBe(true);
    expect(await verifyPassword('kampus2027', hash)).toBe(false);
  });

  it('aynı şifre için her seferinde farklı özet üretir (tuz)', async () => {
    expect(await hashPassword('kampus2026')).not.toBe(await hashPassword('kampus2026'));
  });

  it('bozuk özette hata vermeden false döner', async () => {
    expect(await verifyPassword('kampus2026', 'silindi')).toBe(false);
    expect(await verifyPassword('kampus2026', 'bcrypt$x$y')).toBe(false);
  });
});
