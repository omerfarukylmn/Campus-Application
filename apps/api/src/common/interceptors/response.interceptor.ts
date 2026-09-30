import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import { map, type Observable } from 'rxjs';
import { Paginated } from '../pagination/paginated.js';

/**
 * Başarılı her yanıtı { data } veya { data, meta } zarfına koyar. Sahibi: Üye 2
 * Controller'lar zarfı kendileri oluşturmaz; düz nesne, dizi veya Paginated döndürür.
 */
@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next
      .handle()
      .pipe(
        map((result: unknown) =>
          result instanceof Paginated
            ? { data: result.items, meta: result.meta }
            : { data: result ?? null },
        ),
      );
  }
}
