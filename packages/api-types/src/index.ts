/**
 * Mobil ve admin panelinin API tipleri. schema.d.ts otomatik üretilir (`pnpm gen:api`);
 * bu dosya yalnızca kısa yollar sağlar. Kullanım:
 *
 *   import type { Schemas } from '@kampus/api-types';
 *   type Link = Schemas['LinkDto'];
 */
import type { components, operations, paths } from './schema.js';

export type { components, operations, paths };

/** Swagger'daki DTO şemaları: Schemas['LinkDto'], Schemas['CreateLinkDto'] ... */
export type Schemas = components['schemas'];
