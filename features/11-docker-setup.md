# Docker Setup

**Status:** ⏳ Pending  
**Priority:** P1  
**Estimated Time:** 2-3 hours

## Beschreibung

Docker-Containerisierung für das Deployment auf Coolify/VPS mit persistenten Volumes für Content.

## Dockerfile

```dockerfile
FROM node:20-alpine AS base

# Dependencies
FROM base AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

# Builder
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# Runner
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Content directory
RUN mkdir -p /app/content/posts /app/content/media/uploads
RUN chown -R nextjs:nodejs /app/content

USER nextjs

EXPOSE 3000

ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

CMD ["node", "server.js"]
```

## docker-compose.yml

```yaml
version: "3.8"

services:
  cms:
    build: .
    ports:
      - "3000:3000"
    volumes:
      - ./content:/app/content
    environment:
      - NODE_ENV=production
      - NEXTAUTH_SECRET=${NEXTAUTH_SECRET}
      - NEXTAUTH_URL=${NEXTAUTH_URL}
      - ADMIN_EMAIL=${ADMIN_EMAIL}
      - ADMIN_PASSWORD=${ADMIN_PASSWORD}
      - WEBHOOK_URL=${WEBHOOK_URL}
      - WEBHOOK_SECRET=${WEBHOOK_SECRET}
    restart: unless-stopped
```

## Next.js Config für Docker

```ts
// next.config.ts
const nextConfig = {
	output: "standalone",
};

export default nextConfig;
```

## Volume Strategy

### Persistent Data

```
/app/content (Container)
  ↓ mounted to
./content (Host)
```

### Backup Strategy

- Content Ordner ist auf Host-System
- Einfaches Backup via rsync/tar
- Git-Integration möglich

## .dockerignore

```
node_modules
.next
.git
.github
.env*
content/*
!content/posts/.gitkeep
!content/media/.gitkeep
```

## Coolify Deployment

### Build Settings

- Build Command: `docker build -t flaty-cms .`
- Port: 3000
- Volume Mount: `/app/content`

### Environment Variables

Alle Secrets via Coolify UI setzen

## Health Check

```dockerfile
HEALTHCHECK --interval=30s --timeout=3s \
  CMD node -e "require('http').get('http://localhost:3000', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"
```

## Dateien zu erstellen

- `Dockerfile`
- `docker-compose.yml`
- `.dockerignore`
- `scripts/docker-build.sh` (optional)

## Testing

### Local Docker Build

```bash
docker build -t flaty-cms .
docker run -p 3000:3000 -v $(pwd)/content:/app/content flaty-cms
```

### Logs

```bash
docker logs -f <container-id>
```

## Performance

- Multi-stage Build für kleinere Images
- Alpine Linux Base (< 100MB)
- .next/standalone für optimale Size

## Security

- Non-root User (nextjs)
- Read-only Filesystem (außer /app/content)
- No unnecessary packages
- Regular Base Image Updates

## Nice-to-have

- Docker Compose multi-environment
- Redis für Sessions (später)
- Nginx Reverse Proxy
- SSL/TLS Termination
