import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp, setupSwagger } from './app.setup.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  // Swagger yalnızca geliştirmede açık; sunucuda API'nin haritası dışarıya gösterilmez
  const production = process.env.NODE_ENV === 'production';
  if (!production) setupSwagger(app);
  // Docker durdururken açık istekler bitsin, veritabanı bağlantısı düzgün kapansın
  app.enableShutdownHooks();

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  Logger.log(
    production
      ? `API ${port} numaralı kapıda çalışıyor (üretim)`
      : `API http://localhost:${port}/api/v1 · Swagger http://localhost:${port}/api/docs`,
  );
}

await bootstrap();
