import { NextRequest, NextResponse } from "next/server";
import { getMediaFiles } from "@/lib/media";
import { successResponse, errorResponse } from "@/lib/api-response";
import { requireAuth, unauthorizedResponse } from "@/lib/auth-helpers";

/**
 * GET /api/media
 * Get list of all media files
 * Requires authentication
 */
export async function GET(request: NextRequest) {
	try {
		// Check authentication
		await requireAuth();

		// Get all media files
		const mediaFiles = await getMediaFiles();

		// Sort by createdAt (newest first)
		mediaFiles.sort(
			(a, b) =>
				new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
		);

		return successResponse({
			files: mediaFiles,
			count: mediaFiles.length,
		});
	} catch (error) {
		if (error instanceof Error && error.name === "AuthError") {
			return unauthorizedResponse();
		}
		console.error("Error fetching media files:", error);
		return errorResponse("Failed to fetch media files", 500);
	}
}
