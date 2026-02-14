# Authentication

**Status:** ✅ Completed  
**Priority:** P1  
**Estimated Time:** 3-4 hours  
**Actual Time:** ~2 hours

## Beschreibung

Benutzer-Authentifizierung mit next-auth (Auth.js v5) für den Single-User-Zugang zum CMS.

## Implementation (Completed)

### ✅ Credentials Provider

- Username + Password Login
- Session-basiert
- Einfach zu implementieren

### Alternative: Magic Link

- Passwordless via Email
- Bessere UX
- Benötigt Email-Service

**Empfehlung:** Start mit Credentials, später Magic Link optional

## Features

### Login Page

- Email/Password Form
- Error Messages
- Redirect nach Login → Dashboard

### Session Management

- Server Components: `await auth()`
- Client Components: `useSession()`
- Session Timeout: 7 Tage

### Logout

- Button in Navigation
- Session löschen
- Redirect zu Login

## Technische Details

### Installation

```bash
npm install next-auth@beta
```

### Environment Variables

```env
NEXTAUTH_SECRET=your-secret-here
NEXTAUTH_URL=http://localhost:3000
```

### Auth Configuration

```ts
// src/lib/auth.ts
export const { handlers, auth, signIn, signOut } = NextAuth({
	providers: [
		Credentials({
			async authorize(credentials) {
				// Validate credentials
				// For single-user: check against env variable
				if (
					credentials.email === process.env.ADMIN_EMAIL &&
					credentials.password === process.env.ADMIN_PASSWORD
				) {
					return { id: "1", email: process.env.ADMIN_EMAIL, name: "Admin" };
				}
				return null;
			},
		}),
	],
	session: { strategy: "jwt" },
	pages: {
		signIn: "/login",
	},
});
```

### Single User Setup

```env
ADMIN_USERNAME=admin
ADMIN_PASSWORD=your-secure-password
```

## Dateien zu erstellen

- `src/lib/auth.ts`
- `src/app/api/auth/[...nextauth]/route.ts`
- `src/app/login/page.tsx`
- `src/middleware.ts` (Route Protection)
- `src/components/LoginForm.tsx`
- `src/components/LogoutButton.tsx`

## Route Protection

### Middleware

```ts
// src/middleware.ts
export { auth as middleware } from "@/lib/auth";

export const config = {
	matcher: ["/((?!api|_next/static|_next/image|favicon.ico|login).*)"],
};
```

### Manual Check

```ts
const session = await auth();
if (!session) {
	redirect("/login");
}
```

## UI Components

- Login Form (shadcn)
- User Menu/Dropdown in Header
- Protected Layout Wrapper

## Migration Path (Später)

Single User → Multi User:

1. User Datenbank (JSON File)
2. User Roles (Admin, Editor)
3. Bcrypt für Password Hashing
4. User Management UI

## Security

- CSRF Protection (built-in)
- HTTP-Only Cookies
- Secure Password Requirements
- Rate Limiting für Login (später)

## Nice-to-have

- Remember Me
- Password Reset Flow
- 2FA (später)
- OAuth Providers (GitHub, Google)
