/**
 * Sunucuda ilk yönetici hesabını açar (üretimde örnek hesap yoktur). Sahibi: Üye 2
 *   pnpm --filter api create-admin ad.soyad@firat.edu.tr "Ad Soyad"
 * Docker'da:  docker compose -f docker-compose.prod.yml exec api pnpm --filter api create-admin ...
 *
 * Hesap yoksa açılır ve rastgele, güçlü bir geçici şifre BİR KEZ ekrana yazılır. Hesap varsa yalnızca
 * ADMIN rolü eklenir; şifresine dokunulmaz (sıfırlamak için sona --yeni-sifre ekleyin).
 * Girişten sonra şifre uygulamada Profil → Ayarlar → Şifre değiştir'den değiştirilir.
 */
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { isValidPassword, Role } from '@kampus/shared';
import { PrismaClient } from '../generated/prisma/client.js';
import { hashPassword } from '../modules/auth/password.js';

const [emailArg, fullNameArg, ...flags] = process.argv.slice(2);
const email = emailArg?.trim().toLowerCase();
const fullName = fullNameArg?.trim();
const resetPassword = flags.includes('--yeni-sifre');

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !fullName) {
  console.error('Kullanım: pnpm --filter api create-admin <e-posta> "<Ad Soyad>" [--yeni-sifre]');
  process.exit(1);
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL tanımlı değil');

/** Karışık harf + rakam, 16 karakter; şifre kuralını (harf ve rakam) her zaman sağlar */
function temporaryPassword(): string {
  for (;;) {
    const candidate = randomBytes(12).toString('base64url').slice(0, 16);
    if (isValidPassword(candidate) && /[a-z]/i.test(candidate) && /\d/.test(candidate)) {
      return candidate;
    }
  }
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
try {
  const existing = await prisma.user.findUnique({ where: { email } });
  let password: string | null = null;
  let userId: string;

  if (existing) {
    userId = existing.id;
    const data: Parameters<typeof prisma.user.update>[0]['data'] = {
      deletedAt: null,
      suspendedAt: null,
      suspendReason: null,
      isEmailVerified: true,
    };
    if (resetPassword) {
      password = temporaryPassword();
      data.passwordHash = await hashPassword(password);
      data.failedLoginCount = 0;
      data.lockedUntil = null;
    }
    await prisma.user.update({ where: { id: userId }, data });
  } else {
    password = temporaryPassword();
    const created = await prisma.user.create({
      data: {
        email,
        fullName,
        passwordHash: await hashPassword(password),
        isEmailVerified: true,
        profile: { create: {} },
      },
    });
    userId = created.id;
  }

  await prisma.userRole.upsert({
    where: { userId_role: { userId, role: Role.ADMIN } },
    create: { userId, role: Role.ADMIN },
    update: {},
  });

  console.log(`\n✓ ${email} artık yönetici (ADMIN).`);
  if (password) {
    console.log(`  Geçici şifre: ${password}`);
    console.log(
      '  Bu şifre bir daha gösterilmez; girişten sonra Profil → Ayarlar → Şifre değiştir.\n',
    );
  } else {
    console.log('  Şifresi değişmedi (sıfırlamak için komutun sonuna --yeni-sifre ekleyin).\n');
  }
} finally {
  await prisma.$disconnect();
}
