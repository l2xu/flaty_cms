/**
 * API Authentication Utilities
 * Handles API key validation for the Content API
 */

/**
 * Validate API key from request headers
 * @param request - The incoming request
 * @returns true if valid, false otherwise
 */
export function validateApiKey(request: Request): boolean {
	const apiKey = process.env.CONTENT_API_KEY;

	// If no API key is configured, deny access
	if (!apiKey) {
		console.warn("CONTENT_API_KEY not configured. Content API access denied.");
		return false;
	}

	// Get authorization header
	const authHeader = request.headers.get("authorization");

	if (!authHeader) {
		return false;
	}

	// Expected format: "Bearer {api-key}"
	const [type, token] = authHeader.split(" ");

	if (type !== "Bearer" || !token) {
		return false;
	}

	// Constant-time comparison to prevent timing attacks
	return timingSafeEqual(token, apiKey);
}

/**
 * Timing-safe string comparison
 * Prevents timing attack vulnerabilities
 */
function timingSafeEqual(a: string, b: string): boolean {
	if (a.length !== b.length) {
		return false;
	}

	let result = 0;
	for (let i = 0; i < a.length; i++) {
		result |= a.charCodeAt(i) ^ b.charCodeAt(i);
	}

	return result === 0;
}

/**
 * Extract API key from authorization header
 * @param request - The incoming request
 * @returns API key or null
 */
export function extractApiKey(request: Request): string | null {
	const authHeader = request.headers.get("authorization");

	if (!authHeader) {
		return null;
	}

	const [type, token] = authHeader.split(" ");

	if (type !== "Bearer" || !token) {
		return null;
	}

	return token;
}
