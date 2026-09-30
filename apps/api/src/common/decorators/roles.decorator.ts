import { SetMetadata } from '@nestjs/common';
import type { Role } from '@kampus/shared';

export const ROLES_KEY = 'roles';

/**
 * Uç noktayı belirli rollere açar: @Roles(Role.COMMUNITY_MANAGER)
 * ADMIN her uç noktaya erişebilir; ayrıca yazmaya gerek yoktur.
 * Kendi guard'ınızı yazmayın, bunu kullanın.
 */
export const Roles = (...roles: Role[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_KEY, roles);
