# Multi-stage Dockerfile for Google Cloud Run deployment
# Stage 1: Builder
FROM node:22-alpine AS builder

WORKDIR /app

# Install dependencies needed for build
COPY package.json package-lock.json ./
RUN npm ci

# Copy source and configurations
COPY tsconfig.json tsconfig.server.json vite.config.ts ./
COPY src/ ./src/
COPY public/ ./public/
COPY fixtures/ ./fixtures/

# Build client and server artifacts
RUN npm run build

# Prune devDependencies to keep image lean
RUN npm prune --omit=dev

# Stage 2: Production Runner
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production \
    PORT=3000

# Run container as unprivileged non-root user
USER node

# Copy production runtime files from builder
COPY --chown=node:node package.json ./
COPY --chown=node:node --from=builder /app/node_modules ./node_modules
COPY --chown=node:node --from=builder /app/dist ./dist
COPY --chown=node:node --from=builder /app/fixtures ./fixtures

EXPOSE 3000

# Cloud Run / Container Liveness probe
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:${PORT:-3000}/health || exit 1

# Start BreatheWise Express production server
CMD ["node", "dist/server/index.js"]
