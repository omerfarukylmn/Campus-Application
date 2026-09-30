import { type CanActivate, type ExecutionContext, HttpStatus, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { CommonErrorCode } from '@kampus/shared';
import type { AuthenticatedRequest, JwtPayload } from '../auth/auth-user.js';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';
import { AppException } from '../errors/app.exception.js';

/** Global guard: Bearer token'ı doğrular ve req.user'ı doldurur. Sahibi: Üye 2 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = extractBearerToken(request.headers.authorization);

    if (token) {
      try {
        const payload = await this.jwt.verifyAsync<JwtPayload>(token);
        request.user = { id: payload.sub, roles: payload.roles ?? [] };
      } catch {
        if (!isPublic) {
          throw new AppException(
            CommonErrorCode.UNAUTHORIZED,
            'Oturum geçersiz veya süresi dolmuş',
            HttpStatus.UNAUTHORIZED,
          );
        }
      }
    }

    if (!isPublic && !request.user) {
      throw new AppException(
        CommonErrorCode.UNAUTHORIZED,
        'Bu işlem için giriş yapmalısınız',
        HttpStatus.UNAUTHORIZED,
      );
    }
    return true;
  }
}

function extractBearerToken(header: string | undefined): string | undefined {
  if (!header) return undefined;
  const [scheme, value] = header.split(' ');
  return scheme === 'Bearer' && value ? value : undefined;
}
