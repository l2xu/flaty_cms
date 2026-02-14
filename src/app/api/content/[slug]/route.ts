import { NextRequest, NextResponse } from "next/server";
import { getPostBySlug } from "@/lib/content";
import { validateApiKey } from "@/lib/auth-api";
import { errorResponse, successResponse } from "@/lib/api-response";

/**
 * GET /api/content/[slug]
 * Get a single published post by slug
 * Requires API key authentication
 */
export async function GET(
	request: NextRequest,
	{ params }: { params: Promise<{ slug: string }> },
) {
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
		const { slug } = await params;

		// Get post by slug
		const post = await getPostBySlug(slug);

		// Check if post exists and is published
		if (!post) {
			return errorResponse("Post not found", 404);
		}

		if (post.status !== "published") {
			return errorResponse("Post not found", 404);
		}

		// Create response with CORS headers and caching
		const response = NextResponse.json(
			{
				success: true,
				data: post,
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

		// Generate ETag based on post content
		const etag = generateETag(post);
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
		console.error("Error fetching post by slug:", error);
		return errorResponse("Failed to fetch post", 500);
	}
}

/**
 * OPTIONS /api/content/[slug]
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
 * Generate ETag for a single post
 * Based on post ID and update timestamp
 */
function generateETag(post: any): string {
	const updateTime = new Date(post.updatedAt).getTime();
	return `${post.id}-${updateTime}`;
}
