import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// Prisma 7 .env dosyasını kendiliğinden yüklemez; yukarıdaki dotenv/config bunu yapar.
export default defineConfig({
  // Her modülün modelleri prisma/schema/<modul>.prisma dosyasında durur.
  schema: 'prisma/schema',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed/index.ts',
  },
  datasource: {
    url: process.env.DATABASE_URL ?? 'postgresql://kampus:kampus@localhost:5433/kampus',
  },
});
