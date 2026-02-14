# Environment Configuration

**Status:** ⏳ Pending  
**Priority:** P1  
**Estimated Time:** 1 hour

## Beschreibung

Sauberes Environment-Management mit Validierung und Type-Safety für alle Konfigurationsvariablen.

## Environment Variables

### `.env.local` (Development)

```env
# App
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Authentication
NEXTAUTH_SECRET=your-local-secret-generate-with-openssl
NEXTAUTH_URL=http://localhost:3000

# Admin User (Single-User Mode)
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your-secure-password

# Webhook
WEBHOOK_URL=https://your-build-service.com/webhook
WEBHOOK_SECRET=webhook-secret-key

# Content API
CONTENT_API_KEY=secret-api-key-for-content-access

# Optional
ENVIRONMENT=development
```

### `.env.production` (Docker/Prod)

```env
NODE_ENV=production
NEXT_PUBLIC_APP_URL=https://cms.yourdomain.com

NEXTAUTH_SECRET=<strong-production-secret>
NEXTAUTH_URL=https://cms.yourdomain.com

ADMIN_EMAIL=<production-email>
ADMIN_PASSWORD=<hashed-or-strong-password>

WEBHOOK_URL=<production-webhook>
WEBHOOK_SECRET=<production-webhook-secret>

CONTENT_API_KEY=<production-api-key>
```

## Type-Safe Config

```ts
// src/lib/env.ts
import { z } from "zod";

const envSchema = z.object({
	NODE_ENV: z
		.enum(["development", "production", "test"])
		.default("development"),
	NEXTAUTH_SECRET: z.string().min(32),
	NEXTAUTH_URL: z.string().url(),
	ADMIN_EMAIL: z.string().email(),
	ADMIN_PASSWORD: z.string().min(8),
	WEBHOOK_URL: z.string().url().optional(),
	WEBHOOK_SECRET: z.string().optional(),
	CONTENT_API_KEY: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

function validateEnv(): Env {
	const parsed = envSchema.safeParse(process.env);

	if (!parsed.success) {
		console.error(
			"❌ Invalid environment variables:",
			parsed.error.flatten().fieldErrors,
		);
		throw new Error("Invalid environment variables");
	}

	return parsed.data;
}

export const env = validateEnv();
```

## Usage

```ts
import { env } from "@/lib/env";

// Type-safe access
const secret = env.NEXTAUTH_SECRET;
const webhookUrl = env.WEBHOOK_URL;
```

## Dateien zu erstellen

- `.env.local` (nicht in Git)
- `.env.example` (Template für neue Instanzen)
- `src/lib/env.ts` (Validation)

## `.env.example`

```env
# Copy this file to .env.local and fill in your values

# Authentication
NEXTAUTH_SECRET=generate-with: openssl rand -base64 32
NEXTAUTH_URL=http://localhost:3000

# Admin Credentials (Single User)
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your-secure-password

# Webhook Configuration
WEBHOOK_URL=https://your-webhook-endpoint.com
WEBHOOK_SECRET=your-webhook-secret

# Content API (for external access)
CONTENT_API_KEY=your-api-key-here
```

## GitIgnore

```
.env
.env.local
.env.production
.env.*.local
```

## Secret Generation

### NEXTAUTH_SECRET

```bash
openssl rand -base64 32
```

### WEBHOOK_SECRET

```bash
openssl rand -hex 32
```

### CONTENT_API_KEY

```bash
openssl rand -base64 24
```

## Coolify Integration

1. Set all ENV vars in Coolify UI
2. Docker inherits from Coolify
3. No .env files in production

## Validation on Startup

```ts
// src/app/layout.tsx or middleware
import { env } from "@/lib/env";

// This will fail fast if env is invalid
console.log("✓ Environment variables validated");
```

## Multi-Environment Support

```ts
export const isDevelopment = env.NODE_ENV === "development";
export const isProduction = env.NODE_ENV === "production";

if (isDevelopment) {
	// Dev-only features (detailed logging, etc.)
}
```

## Security Best Practices

- Never commit .env files
- Use strong secrets in production
- Rotate secrets regularly
- Use different secrets per environment
- Minimal exposure (nur was nötig ist)

## Documentation

Create `docs/environment.md` with:

- All available ENV vars
- Required vs Optional
- How to generate secrets
- Troubleshooting
