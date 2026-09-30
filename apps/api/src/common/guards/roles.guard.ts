import { type CanActivate, type ExecutionContext, HttpStatus, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { CommonErrorCode, Role } from '@kampus/shared';
import type { AuthenticatedRequest } from '../auth/auth-user.js';
import { ROLES_KEY } from '../decorators/roles.decorator.js';
import { AppException } from '../errors/app.exception.js';

/** Global guard: @Roles(...) ile işaretli uç noktalarda rol kontrolü yapar. Sahibi: Üye 2 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) return true;

    const user = context.switchToHttp().getRequest<AuthenticatedRequest>().user;
    if (!user) {
      throw new AppException(
        CommonErrorCode.UNAUTHORIZED,
        'Bu işlem için giriş yapmalısınız',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const allowed =
      user.roles.includes(Role.ADMIN) || required.some((role) => user.roles.includes(role));
    if (!allowed) {
      throw new AppException(
        CommonErrorCode.FORBIDDEN,
        'Bu işlem için yetkiniz yok',
        HttpStatus.FORBIDDEN,
      );
    }
    return true;
  }
}
