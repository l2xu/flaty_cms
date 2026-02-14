import { NextRequest, NextResponse } from "next/server";
import { getPublishedPosts } from "@/lib/content";
import { validateApiKey } from "@/lib/auth-api";
import { errorResponse, successResponse } from "@/lib/api-response";

/**
 * GET /api/content
 * Public read-only API for fetching published posts
 * Requires API key authentication
 */
export async function GET(request: NextRequest) {
	// Validate API key
	if (!validateApiKey(request)) {
		return NextResponse.json(
			{
				success: false,
				error: {
					message: "Unauthorized. Valid API key required.",
					code: "UNAUTHORIZED",
				},
			},
			{
				status: 401,
				headers: {
					"WWW-Authenticate": 'Bearer realm="Content API"',
				},
			},
		);
	}

	try {
		const { searchParams } = new URL(request.url);

		// Parse pagination parameters
		const limitParam = searchParams.get("limit");
		const offsetParam = searchParams.get("offset");

		const limit = limitParam ? parseInt(limitParam, 10) : undefined;
		const offset = offsetParam ? parseInt(offsetParam, 10) : 0;

		// Validate pagination parameters
		if (limit !== undefined && (isNaN(limit) || limit < 1 || limit > 100)) {
			return errorResponse("Invalid limit parameter (must be 1-100)", 400);
		}

		if (isNaN(offset) || offset < 0) {
			return errorResponse("Invalid offset parameter (must be >= 0)", 400);
		}

		// Get published posts with pagination
		const { posts, total } = await getPublishedPosts(limit, offset);

		// Create response with CORS headers and caching
		const response = NextResponse.json(
			{
				success: true,
				data: {
					posts,
					total,
					limit: limit || total,
					offset,
				},
			},
			{ status: 200 },
		);

		// CORS headers for external access
		response.headers.set("Access-Control-Allow-Origin", "*");
		response.headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
		response.headers.set(
			"Access-Control-Allow-Headers",
			"Authorization, Content-Type",
		);

		// Caching headers
		response.headers.set(
			"Cache-Control",
			"public, max-age=60, s-maxage=300, stale-while-revalidate=600",
		);

		// Generate simple ETag based on post count and last update
		const etag = generateETag(posts, total);
		response.headers.set("ETag", `"${etag}"`);

		// Check if client has cached version
		const clientETag = request.headers.get("if-none-match");
		if (clientETag === `"${etag}"`) {
			return new NextResponse(null, {
				status: 304,
				headers: response.headers,
			});
		}

		return response;
	} catch (error) {
		console.error("Error fetching published posts:", error);
		return errorResponse("Failed to fetch published posts", 500);
	}
}

/**
 * OPTIONS /api/content
 * Handle CORS preflight requests
 */
export async function OPTIONS() {
	return new NextResponse(null, {
		status: 204,
		headers: {
			"Access-Control-Allow-Origin": "*",
			"Access-Control-Allow-Methods": "GET, OPTIONS",
			"Access-Control-Allow-Headers": "Authorization, Content-Type",
			"Access-Control-Max-Age": "86400", // 24 hours
		},
	});
}

/**
 * Generate ETag for caching
 * Based on total count and latest update timestamp
 */
function generateETag(posts: any[], total: number): string {
	const latestUpdate =
		posts.length > 0
			? posts.reduce((latest, post) => {
					const postTime = new Date(post.updatedAt).getTime();
					return postTime > latest ? postTime : latest;
				}, 0)
			: Date.now();

	return `${total}-${latestUpdate}`;
}
