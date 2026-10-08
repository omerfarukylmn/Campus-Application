# Kampüs API — üretim imajı. Sahibi: Üye 7
# Derleme bağlamı depo köküdür; deploy/docker-compose.yml bu dosyayı kullanır:
#   docker build -f apps/api/Dockerfile -t kampus-api .
# Açılışta bekleyen migration'lar uygulanır (prisma migrate deploy), sonra API başlar.

FROM node:22-bookworm-slim AS build
RUN corepack enable
WORKDIR /repo

# 1) Paketleri lock dosyasına göre önceden indir (yalnızca lock değişince yeniden çalışır)
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
RUN pnpm fetch

# 2) Çalışma alanı listesi + API ve ortak paketin kaynağı
COPY apps/admin/package.json apps/admin/
COPY apps/mobile/package.json apps/mobile/
COPY packages/api-types/package.json packages/api-types/
COPY packages/shared packages/shared
COPY apps/api apps/api

# 3) Kur (kökteki postinstall shared'i derler ve Prisma istemcisini üretir), API'yi derle,
#    sonra yalnızca API'nin bağımlılıklarıyla bağımsız bir klasör çıkar (/out)
RUN pnpm install --offline --frozen-lockfile --filter "api..." \
  && pnpm --filter api build \
  && pnpm --filter api deploy --legacy /out

FROM node:22-bookworm-slim
# Prisma'nın migration motoru OpenSSL 3 ister
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production \
  PORT=3000 \
  MEDIA_DIR=/data/uploads
WORKDIR /app
COPY --from=build --chown=node:node /out /app
RUN mkdir -p /data/uploads && chown -R node:node /data
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://localhost:3000/api/v1/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && exec node dist/main.js"]
