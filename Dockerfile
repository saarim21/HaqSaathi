# Debian slim, not alpine: the local embedding model (spec 019) needs onnxruntime's glibc binaries.
# ---- build stage: Vite SPA + compiled server ----
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---- runtime stage: only production deps + built output ----
FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
# Keep only this machine's onnxruntime binary and drop the browser build (saves ~400 MB).
RUN npm ci --omit=dev && npm cache clean --force \
 && ARCH=$(node -p process.arch) \
 && rm -rf node_modules/onnxruntime-node/bin/napi-v6/darwin node_modules/onnxruntime-node/bin/napi-v6/win32 \
 && find node_modules/onnxruntime-node/bin/napi-v6/linux -mindepth 1 -maxdepth 1 ! -name "$ARCH" -exec rm -rf {} + \
 && rm -rf node_modules/onnxruntime-web
COPY --from=build /app/dist ./dist
COPY --from=build /app/server-dist ./server-dist
COPY --from=build /app/shared/kb ./shared/kb
# The embedding model is baked in at build time; the running server never downloads anything.
RUN node server-dist/features/rag/build.js --model-only
EXPOSE 3000
USER node
CMD ["node", "server-dist/index.js"]
