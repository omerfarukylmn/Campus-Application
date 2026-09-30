/**
 * Auth modülü hazır olana kadar geliştirme için test token'ı üretir.
 *   pnpm --filter api dev-token ADMIN
 *   pnpm --filter api dev-token COMMUNITY_MANAGER STUDENT
 * Çıkan token'ı Swagger'daki "Authorize" butonuna veya admin panelinin giriş ekranına yapıştırın.
 * Yalnızca yerelde kullanın; üretimde çalışmaz.
 */
import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@kampus/shared';

if (process.env.NODE_ENV === 'production') {
  throw new Error('dev-token üretim ortamında kullanılamaz');
}

const secret = process.env.JWT_ACCESS_SECRET;
if (!secret) throw new Error('JWT_ACCESS_SECRET tanımlı değil (apps/api/.env)');

const requested = process.argv.slice(2);
const validRoles = Object.values(Role) as string[];
const invalid = requested.filter((role) => !validRoles.includes(role));
if (invalid.length > 0) {
  throw new Error(`Geçersiz rol: ${invalid.join(', ')}. Geçerli roller: ${validRoles.join(', ')}`);
}

const roles = requested.length > 0 ? requested : [Role.STUDENT];
const userId = process.env.DEV_USER_ID ?? randomUUID();
const token = new JwtService({ secret }).sign({ sub: userId, roles }, { expiresIn: '7d' });

console.log(`Kullanıcı: ${userId}\nRoller: ${roles.join(', ')}\n\n${token}`);
