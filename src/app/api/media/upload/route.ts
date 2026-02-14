import { NextRequest, NextResponse } from "next/server";
import { validateFile, saveUploadedFile } from "@/lib/upload";
import { successResponse, errorResponse } from "@/lib/api-response";
import { requireAuth, unauthorizedResponse } from "@/lib/auth-helpers";

/**
 * POST /api/media/upload
 * Upload a single media file
 * Requires authentication
 */
export async function POST(request: NextRequest) {
	try {
		// Check authentication
		await requireAuth();

		const formData = await request.formData();
		const file = formData.get("file") as File | null;

		if (!file) {
			return errorResponse("No file provided", 400);
		}

		// Validate file
		const validation = validateFile(file);
		if (!validation.valid) {
			return errorResponse(validation.error || "Invalid file", 400);
		}

		// Save file to disk
		const uploadedFile = await saveUploadedFile(file);

		return successResponse(uploadedFile, 201);
	} catch (error) {
		if (error instanceof Error && error.name === "AuthError") {
			return unauthorizedResponse();
		}
		console.error("Upload error:", error);
		return errorResponse("Failed to upload file", 500);
	}
}
