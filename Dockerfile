FROM node:20-alpine AS base

# ── 1. Install dependencies ────────────────────────────────────────────────────
FROM base AS deps
WORKDIR /app

# Install libc6-compat for native modules (e.g. sharp)
RUN apk add --no-cache libc6-compat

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

# Non-root user for security
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy built output
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Create persistent content directories and set ownership
RUN mkdir -p /app/content/posts /app/content/media/uploads \
    && chown -R nextjs:nodejs /app/content

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/api/auth/session', (r) => { process.exit(r.statusCode >= 500 ? 1 : 0) })"

CMD ["node", "server.js"]
