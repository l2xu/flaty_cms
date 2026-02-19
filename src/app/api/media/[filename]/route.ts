import { NextRequest, NextResponse } from "next/server";
import { getMediaFile, deleteMediaFile, renameMediaFile } from "@/lib/media";
import { removeMediaFromPosts } from "@/lib/content";
import { successResponse, errorResponse } from "@/lib/api-response";
import { requireAuth, unauthorizedResponse } from "@/lib/auth-helpers";

/**
 * GET /api/media/[filename]
 * Get single media file metadata
 * Requires authentication
 */
export async function GET(
	request: NextRequest,
	{ params }: { params: Promise<{ filename: string }> },
) {
	try {
		// Check authentication
		await requireAuth();

		const { filename } = await params;

		if (!filename) {
			return errorResponse("Filename is required", 400);
		}

		const mediaFile = await getMediaFile(filename);

		if (!mediaFile) {
			return errorResponse("File not found", 404);
		}

		return successResponse(mediaFile);
	} catch (error) {
		if (error instanceof Error && error.name === "AuthError") {
			return unauthorizedResponse();
		}
		console.error("Error fetching media file:", error);
		return errorResponse("Failed to fetch media file", 500);
	}
}

/**
 * DELETE /api/media/[filename]
 * Delete a media file
 * Requires authentication
 */
export async function DELETE(
	request: NextRequest,
	{ params }: { params: Promise<{ filename: string }> },
) {
	try {
		// Check authentication
		await requireAuth();

		const { filename } = await params;

		if (!filename) {
			return errorResponse("Filename is required", 400);
		}

		const success = await deleteMediaFile(filename);

		if (!success) {
			return errorResponse("Failed to delete file", 500);
		}

		// Remove all references to this file from posts (non-blocking, best-effort)
		removeMediaFromPosts(filename).catch((err) =>
			console.error(
				"Error cleaning up post references after media delete:",
				err,
			),
		);

		return successResponse({ message: "File deleted successfully" });
	} catch (error) {
		if (error instanceof Error && error.name === "AuthError") {
			return unauthorizedResponse();
		}
		console.error("Error deleting media file:", error);
		return errorResponse("Failed to delete file", 500);
	}
}

/**
 * PATCH /api/media/[filename]
 * Rename a media file
 * Requires authentication
 */
export async function PATCH(
	request: NextRequest,
	{ params }: { params: Promise<{ filename: string }> },
) {
	try {
		// Check authentication
		await requireAuth();

		const { filename } = await params;

		if (!filename) {
			return errorResponse("Filename is required", 400);
		}

		const body = await request.json();
		const { newFilename } = body;

		if (!newFilename) {
			return errorResponse("New filename is required", 400);
		}

		const result = await renameMediaFile(filename, newFilename);

		if (!result.success) {
			return errorResponse(result.error || "Failed to rename file", 400);
		}

		return successResponse({
			message: "File renamed successfully",
			filename: result.newFilename,
		});
	} catch (error) {
		if (error instanceof Error && error.name === "AuthError") {
			return unauthorizedResponse();
		}
		console.error("Error renaming media file:", error);
		return errorResponse("Failed to rename file", 500);
	}
}
