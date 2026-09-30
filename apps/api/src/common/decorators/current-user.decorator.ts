import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { AuthenticatedRequest, AuthUser } from '../auth/auth-user.js';

/**
 * Giriş yapmış kullanıcıyı verir: create(@CurrentUser() user: AuthUser)
 * @Public() uç noktalarda token yoksa undefined döner.
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser | undefined =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().user,
);
