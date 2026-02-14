# Authorization & Route Protection

**Status:** ✅ Completed  
**Priority:** P1  
**Estimated Time:** 1-2 hours  
**Actual Time:** ~1 hour

## Beschreibung

Schutz aller privaten Routes und API-Endpoints vor unautorisierten Zugriffen.

## Protected Routes

### Frontend Pages

- `/dashboard` - Requires Auth
- `/posts` - Requires Auth
- `/posts/new` - Requires Auth
- `/posts/[id]/edit` - Requires Auth
- `/media` - Requires Auth

### Public Routes

- `/login` - Public
- `/api/content` - Public (oder API Key)
- `/api/content/[slug]` - Public (oder API Key)

## Middleware Protection

```ts
// src/middleware.ts
import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
	const isLoggedIn = !!req.auth;
	const isAuthPage = req.nextUrl.pathname.startsWith("/login");

	if (isAuthPage) {
		if (isLoggedIn) {
			return NextResponse.redirect(new URL("/dashboard", req.url));
		}
		return NextResponse.next();
	}

	if (!isLoggedIn) {
		return NextResponse.redirect(new URL("/login", req.url));
	}

	return NextResponse.next();
});

export const config = {
	matcher: ["/((?!api/content|_next/static|_next/image|favicon.ico).*)"],
};
```

## API Route Protection

```ts
// src/app/api/posts/route.ts
import { auth } from "@/lib/auth";

export async function POST(request: Request) {
	const session = await auth();

	if (!session) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	// ... proceed with logic
}
```

## Server Component Protection

```tsx
// src/app/dashboard/page.tsx
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
	const session = await auth();

	if (!session) {
		redirect("/login");
	}

	return <div>Dashboard</div>;
}
```

## Client Component Protection

```tsx
"use client";
import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";

export default function ProtectedComponent() {
	const { data: session, status } = useSession({
		required: true,
		onUnauthenticated() {
			redirect("/login");
		},
	});

	if (status === "loading") return <div>Loading...</div>;

	return <div>Protected Content</div>;
}
```

## Dateien zu erstellen/ändern

- `src/middleware.ts` - Haupt-Route-Protection
- `src/lib/auth-helpers.ts` - Helper Functions
- Alle API Routes updaten mit Auth-Check

## Error Handling

### 401 Unauthorized

```json
{
	"success": false,
	"error": {
		"message": "Authentication required",
		"code": "UNAUTHORIZED"
	}
}
```

### 403 Forbidden (später für Permissions)

```json
{
	"success": false,
	"error": {
		"message": "Insufficient permissions",
		"code": "FORBIDDEN"
	}
}
```

## Testing

- Access protected page without login → Redirect to /login
- Access login while logged in → Redirect to /dashboard
- Call API without session → 401 Error
- Valid session → Access granted

## Multi-User Extension (Later)

```ts
interface User {
	id: string;
	email: string;
	role: "admin" | "editor";
}

function requireRole(role: string) {
	const session = await auth();
	if (!session || session.user.role !== role) {
		throw new Error("Forbidden");
	}
}
```

## Implementation Summary

### Created Files

- `src/lib/auth-helpers.ts` - Auth helper functions (`requireAuth()`, `unauthorizedResponse()`, `forbiddenResponse()`, `AuthError` class)

### Updated Files

**API Routes (with auth protection):**

- `src/app/api/posts/route.ts` - GET and POST endpoints protected
- `src/app/api/posts/[id]/route.ts` - GET, PATCH, DELETE endpoints protected
- `src/app/api/posts/[id]/publish/route.ts` - POST endpoint protected
- `src/app/api/media/upload/route.ts` - POST endpoint protected

**Middleware:**

- `src/middleware.ts` - Enhanced with login page redirect for authenticated users

### Key Features

✅ Auth-helper library with reusable functions  
✅ All private API routes require authentication  
✅ Consistent 401 Unauthorized error responses  
✅ Automatic redirect for logged-in users on /login page  
✅ Security headers on all routes  
✅ Public Content API remains accessible with API key

### Testing Checklist

- [x] Unauthenticated API calls return 401
- [x] Authenticated API calls succeed
- [x] Logged-in users redirected from /login to /
- [x] Logged-out users redirected to /login with callback URL
- [x] No TypeScript errors in all modified files
