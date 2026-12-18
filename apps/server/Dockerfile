# =============================================================
# Stage 1: Build Vendure Backend (Server + Worker + Dashboard)
# =============================================================
FROM node:24-trixie-slim AS builder

WORKDIR /app

# Install native dependencies required by sharp, bcrypt, etc.
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

RUN corepack enable && corepack prepare pnpm@12.11.2 --activate

# Copy monorepo workspace files for dependency resolution
COPY pnpm-lock.yaml package.json pnpm-workspace.yaml* .npmrc* ./
COPY apps/packages ./apps/packages
COPY apps/server/package.json ./apps/server/

# Install dependencies needed to build server and workspace packages
RUN pnpm install --filter server... --frozen-lockfile

# Copy server source code and configuration
COPY apps/server ./apps/server

# Build plugin packages, dashboard (vite), server (tsc), and worker (tsc)
RUN pnpm --filter @suisuto/vendure-geoip-plugin build && \
    pnpm --filter @suisuto/vendure-multi-hub-plugin build && \
    pnpm --filter @suisuto/vendure-multi-market-plugin build && \
    pnpm --filter server build

# =============================================================
# Stage 2: Production Runtime
# =============================================================
FROM node:24-trixie-slim AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
# Ensure Node module resolution can locate hoisted and workspace dependencies across all sub-packages
ENV NODE_PATH=/app/apps/server/node_modules:/app/node_modules

RUN corepack enable && corepack prepare pnpm@12.11.2 --activate

# Copy workspace and lock files
COPY pnpm-lock.yaml package.json pnpm-workspace.yaml* .npmrc* ./
COPY apps/server/package.json ./apps/server/
COPY apps/packages/geoip/package.json ./apps/packages/geoip/
COPY apps/packages/multi-hub/package.json ./apps/packages/multi-hub/
COPY apps/packages/multi-market/package.json ./apps/packages/multi-market/

# Copy compiled plugin packages from builder (dist only, no devDependencies)
COPY --from=builder /app/apps/packages/geoip/dist ./apps/packages/geoip/dist
COPY --from=builder /app/apps/packages/multi-hub/dist ./apps/packages/multi-hub/dist
COPY --from=builder /app/apps/packages/multi-market/dist ./apps/packages/multi-market/dist

# Install only production dependencies for server and clean pnpm cache
RUN pnpm install --prod --filter server... --frozen-lockfile && \
    rm -rf /root/.local/share/pnpm/store /root/.cache

# Copy compiled artifacts from builder
COPY --from=builder /app/apps/server/dist ./apps/server/dist
COPY --from=builder /app/apps/server/static ./apps/server/static

# Ensure runtime directories are writable by non-root user
RUN mkdir -p /app/apps/server/static/assets /app/apps/server/static/email/test-emails /app/apps/server/data && \
    chown -R node:node /app/apps/server/static /app/apps/server/data

USER node
WORKDIR /app/apps/server

# Expose Vendure API & Dashboard port
EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]

CMD ["node", "dist/index.js"]
