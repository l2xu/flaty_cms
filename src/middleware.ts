import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";

/**
 * Middleware for Next.js
 * Handles authentication, authorization, and security headers
 */
export default auth(async (request) => {
	const { pathname } = request.nextUrl;
	const session = await auth();

	// Public routes (no authentication required)
	const isPublicRoute =
		pathname.startsWith("/api/content") || // Content API (uses API key)
		pathname.startsWith("/api/auth"); // NextAuth routes

	const isLoginPage = pathname.startsWith("/login");

	// Add security headers for all routes
	const response = NextResponse.next();
	response.headers.set("X-Content-Type-Options", "nosniff");
	response.headers.set("X-Frame-Options", "DENY");
	response.headers.set("X-XSS-Protection", "1; mode=block");

	// Redirect logged-in users away from login page
	if (isLoginPage && session?.user) {
		return NextResponse.redirect(new URL("/", request.url));
	}

	// Check authentication for protected routes
	if (!isPublicRoute && !isLoginPage) {
		if (!session?.user) {
			// Redirect to login page
			const loginUrl = new URL("/login", request.url);
			loginUrl.searchParams.set("callbackUrl", pathname);
			return NextResponse.redirect(loginUrl);
		}
	}

	// User is authenticated or route is public
	return response;
});

/**
 * Configure which routes the middleware runs on
 */
export const config = {
	matcher: [
		/*
		 * Match all request paths except for:
		 * - _next/static (static files)
		 * - _next/image (image optimization files)
		 * - favicon.ico (favicon file)
		 * - public files (public folder)
		 */
		"/((?!_next/static|_next/image|favicon.ico|.*\\..*|public).*)",
	],
};
