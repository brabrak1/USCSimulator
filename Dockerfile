# syntax=docker/dockerfile:1
# The multiplayer server and the built site, as one small image (see README,
# Multiplayer: Deploying). Sized for a 512 MB machine (fly.toml).

# ---- build: the site, the spawn grid, gzip copies ----
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# The spawn grid runs the game's own spawn finder over the whole campus (about half a minute,
# a few hundred MB here at build time), so the server never has to build the campus world
RUN npm run build \
 && node scripts/build-spawn-grid.mjs \
 && node scripts/precompress.mjs dist

# ---- run: only the server, its shared code, the site and the grid ----
FROM node:24-slim
ENV NODE_ENV=production \
    MP_PORT=8787 \
    MP_STATIC_DIR=dist \
    MP_WORLD=grid
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
COPY --from=build /app/src ./src
COPY --from=build /app/server ./server
EXPOSE 8787
# A capped heap (the campus needs about 15 MB of live heap with 100 players) and a small young
# generation keep the process near 100 MB, far inside 512 MB
# A mounted Fly volume belongs to root, so the DATA folder is handed over first; the server itself
# then runs as the ordinary user "node" (exec: it gets Fly's stop signal directly)
CMD ["sh", "-c", "if [ -n \"$DATA\" ]; then mkdir -p \"$DATA\" && chown -R node:node \"$DATA\"; fi; exec setpriv --reuid=node --regid=node --init-groups node --max-old-space-size=256 --max-semi-space-size=2 server/index.mjs"]
