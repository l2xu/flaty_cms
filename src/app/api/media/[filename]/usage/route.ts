import { NextRequest, NextResponse } from "next/server";
import { findPostsUsingMedia } from "@/lib/content";
import { successResponse, errorResponse } from "@/lib/api-response";
import { requireAuth, unauthorizedResponse } from "@/lib/auth-helpers";

/**
 * GET /api/media/[filename]/usage
 * Returns all posts that reference this media file.
 * Requires authentication.
 */
export async function GET(
	request: NextRequest,
	{ params }: { params: Promise<{ filename: string }> },
) {
	try {
		await requireAuth();

		const { filename } = await params;

		if (!filename) {
			return errorResponse("Filename is required", 400);
		}

		const posts = await findPostsUsingMedia(filename);

		return successResponse({ posts });
	} catch (error) {
		if (error instanceof Error && error.name === "AuthError") {
			return unauthorizedResponse();
		}
		console.error("Error fetching media usage:", error);
		return errorResponse("Failed to fetch media usage", 500);
	}
}
