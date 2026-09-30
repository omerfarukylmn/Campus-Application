import type { Role } from '@kampus/shared';
import type { Request } from 'express';

/** Access token'ın içeriği. Token'ı auth modülü (Üye 2) üretir, JwtAuthGuard doğrular. */
export interface JwtPayload {
  sub: string;
  roles: Role[];
}

/** Doğrulanmış isteğe eklenen kullanıcı: @CurrentUser() ile alınır. */
export interface AuthUser {
  id: string;
  roles: Role[];
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}
