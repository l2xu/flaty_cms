import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

/**
 * Auth Helper Functions for API Route Protection
 */

/**
 * Get the current authenticated session
 * Throws 401 error if user is not authenticated
 *
 * Usage in API routes:
 * ```ts
 * const session = await requireAuth();
 * // session is guaranteed to exist here
 * ```
 */
export async function requireAuth() {
	const session = await auth();

	if (!session?.user) {
		throw new AuthError("Authentication required");
	}

	return session;
}

/**
 * Custom error class for authentication failures
 */
export class AuthError extends Error {
	status: number;

	constructor(message: string, status = 401) {
		super(message);
		this.name = "AuthError";
		this.status = status;
	}
}

/**
 * Helper to create unauthorized response
 */
export function unauthorizedResponse(message = "Unauthorized") {
	return NextResponse.json(
		{
			success: false,
			error: {
				message,
				code: "UNAUTHORIZED",
			},
		},
		{ status: 401 },
	);
}

/**
 * Helper to create forbidden response (for future role-based access)
 */
export function forbiddenResponse(message = "Forbidden") {
	return NextResponse.json(
		{
			success: false,
			error: {
				message,
				code: "FORBIDDEN",
			},
		},
		{ status: 403 },
	);
}
