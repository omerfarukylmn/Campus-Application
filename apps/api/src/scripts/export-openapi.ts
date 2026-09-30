/**
 * Swagger şemasını apps/api/openapi.json dosyasına yazar; veritabanı gerekmez.
 * Kullanım (kökten): pnpm gen:api  → ardından packages/api-types yeniden üretilir.
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { NestFactory } from '@nestjs/core';

process.env.DATABASE_URL ??= 'postgresql://openapi:openapi@localhost:5432/openapi';
process.env.JWT_ACCESS_SECRET ??= 'openapi-export-icin-gecici-anahtar-32';

const { AppModule } = await import('../app.module.js');
const { buildOpenApiDocument, configureApp } = await import('../app.setup.js');

const app = await NestFactory.create(AppModule, { logger: ['error', 'warn'] });
configureApp(app);
const document = buildOpenApiDocument(app);
const target = resolve(process.cwd(), 'openapi.json');
writeFileSync(target, `${JSON.stringify(document, null, 2)}\n`);
await app.close();
console.log(`OpenAPI şeması yazıldı: ${target}`);
