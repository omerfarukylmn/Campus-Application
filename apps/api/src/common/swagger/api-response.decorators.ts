import { applyDecorators, type Type } from '@nestjs/common';
import { ApiExtraModels, ApiProperty, ApiResponse, getSchemaPath } from '@nestjs/swagger';

export class PaginationMetaDto {
  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 20 })
  limit: number;

  @ApiProperty({ example: 134 })
  total: number;
}

/**
 * Swagger'a { data: Model } zarfını doğru tanıtır; mobil/admin tipleri buradan üretilir.
 *   @ApiDataResponse(LinkDto)                    → { data: LinkDto }
 *   @ApiDataResponse(LinkDto, { isArray: true }) → { data: LinkDto[] }
 */
export function ApiDataResponse(
  model: Type<unknown>,
  options: { isArray?: boolean; status?: number } = {},
): MethodDecorator & ClassDecorator {
  const ref = { $ref: getSchemaPath(model) };
  return applyDecorators(
    ApiExtraModels(model),
    ApiResponse({
      status: options.status ?? 200,
      schema: {
        type: 'object',
        required: ['data'],
        properties: { data: options.isArray ? { type: 'array', items: ref } : ref },
      },
    }),
  );
}

/** Swagger'a { data: Model[], meta: PaginationMeta } zarfını tanıtır. */
export function ApiPaginatedResponse(model: Type<unknown>): MethodDecorator & ClassDecorator {
  return applyDecorators(
    ApiExtraModels(model, PaginationMetaDto),
    ApiResponse({
      status: 200,
      schema: {
        type: 'object',
        required: ['data', 'meta'],
        properties: {
          data: { type: 'array', items: { $ref: getSchemaPath(model) } },
          meta: { $ref: getSchemaPath(PaginationMetaDto) },
        },
      },
    }),
  );
}
