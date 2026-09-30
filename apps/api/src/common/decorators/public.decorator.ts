import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Giriş gerektirmeyen uç noktalar için. Varsayılan olarak HER uç nokta giriş ister.
 * Token gönderilmişse ve geçerliyse @CurrentUser() yine dolu gelir.
 */
export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(IS_PUBLIC_KEY, true);
