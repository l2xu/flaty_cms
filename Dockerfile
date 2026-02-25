FROM node:20-alpine AS base

# ── 1. Install dependencies ────────────────────────────────────────────────────
FROM base AS deps
WORKDIR /app

# Install libc6-compat for native modules (e.g. sharp) and su-exec for privilege dropping
RUN apk add --no-cache libc6-compat su-exec

COPY package*.json ./
RUN npm ci

# ── 2. Build ───────────────────────────────────────────────────────────────────
FROM base AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build-time env vars (not secret – these are only used during `next build`)
ENV NEXT_TELEMETRY_DISABLED=1

RUN npm run build

# ── 3. Production runner ───────────────────────────────────────────────────────
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# su-exec for runtime privilege dropping
RUN apk add --no-cache su-exec

# Non-root user for security
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy built output
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Copy entrypoint script (runs as root, drops to nextjs after fixing permissions)
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/api/auth/session', (r) => { process.exit(r.statusCode >= 500 ? 1 : 0) })"

ENTRYPOINT ["/entrypoint.sh"]
