# DENOOR sunucusu — kafedeki mini PC icin tek imaj
#
# Imaj hem API'yi hem derlenmis arayuzu tasir; ayrica pg_dump/pg_restore
# icerir ki gece yedegi ek bir kurulum istemesin.

FROM node:20-alpine AS build
WORKDIR /app

# Once yalnizca manifestler kopyalanir: kod degisince npm ci tekrar kosmaz.
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY packages/okc/package.json packages/okc/
COPY apps/api/package.json apps/api/
COPY apps/pos/package.json apps/pos/
RUN npm ci

COPY tsconfig.base.json ./
COPY packages packages
COPY apps apps
RUN npm run build

FROM node:20-alpine AS runtime
# postgresql-client: yedek (pg_dump) ve geri yukleme (pg_restore)
# tzdata: gun sonu ve gece yedegi Europe/Istanbul saatine gore calisir
RUN apk add --no-cache postgresql16-client tzdata
ENV NODE_ENV=production TZ=Europe/Istanbul
WORKDIR /app

COPY --from=build /app/package.json /app/package-lock.json ./
COPY --from=build /app/node_modules node_modules
COPY --from=build /app/packages packages
COPY --from=build /app/apps/api/package.json apps/api/
COPY --from=build /app/apps/api/dist apps/api/dist
COPY --from=build /app/apps/api/prisma apps/api/prisma
COPY --from=build /app/apps/pos/dist apps/pos/dist

EXPOSE 5180
# Migrasyonlar acilista uygulanir; mini PC'de elle komut calistirmak gerekmez.
CMD ["sh", "-c", "npx prisma migrate deploy --schema apps/api/prisma/schema.prisma && node apps/api/dist/src/main.js"]
