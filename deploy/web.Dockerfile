# Yönetim paneli + HTTPS kapısı (Caddy). Sahibi: Üye 7
# Panel derlenir, Caddy hem paneli sunar hem de API'ye giden istekleri iletir. Let's Encrypt
# sertifikasını Caddy kendisi alır ve yeniler. Derleme bağlamı depo köküdür.

FROM node:22-bookworm-slim AS admin
RUN corepack enable
WORKDIR /repo
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
RUN pnpm fetch
COPY apps/api/package.json apps/api/
COPY apps/mobile/package.json apps/mobile/
COPY packages packages
COPY apps/admin apps/admin
# Panelin konuşacağı API adresi derlemeye gömülür (ör. https://api.ornek.com/api/v1)
ARG VITE_API_URL
RUN test -n "$VITE_API_URL" || (echo "VITE_API_URL boş: deploy/.env içinde API_DOMAIN'i doldurun" && exit 1)
# Kökteki postinstall API'ye ait (Prisma); panel için gerekmediğinden betikler atlanır
RUN pnpm install --offline --frozen-lockfile --filter "admin..." --ignore-scripts \
  && pnpm --filter @kampus/shared build \
  && VITE_API_URL="$VITE_API_URL" pnpm --filter admin build

FROM caddy:2-alpine
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=admin /repo/apps/admin/dist /srv/admin
