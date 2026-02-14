import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

/**
 * GET /api/media/serve/[...path]
 * Serve uploaded media files
 */
export async function GET(
	request: NextRequest,
	{ params }: { params: Promise<{ path: string[] }> },
) {
	try {
		const { path: filePath } = await params;

		if (!filePath || filePath.length === 0) {
			return new NextResponse("File not found", { status: 404 });
		}

		// Build the full file path
		const fullPath = path.join(
			process.cwd(),
			"content",
			"media",
			"uploads",
			...filePath,
		);

		// Security: Ensure the path is within the uploads directory
		const uploadsDir = path.join(process.cwd(), "content", "media", "uploads");
		if (!fullPath.startsWith(uploadsDir)) {
			return new NextResponse("Forbidden", { status: 403 });
		}

		// Check if file exists
		try {
			await fs.access(fullPath);
		} catch {
			return new NextResponse("File not found", { status: 404 });
		}

		// Read the file
		const fileBuffer = await fs.readFile(fullPath);

		// Determine content type based on file extension
		const ext = path.extname(fullPath).toLowerCase();
		const contentTypeMap: Record<string, string> = {
			".jpg": "image/jpeg",
			".jpeg": "image/jpeg",
			".png": "image/png",
			".gif": "image/gif",
			".webp": "image/webp",
			".svg": "image/svg+xml",
			".pdf": "application/pdf",
		};

		const contentType = contentTypeMap[ext] || "application/octet-stream";

		// Return the file with appropriate headers
		return new NextResponse(fileBuffer, {
			headers: {
				"Content-Type": contentType,
				"Cache-Control": "public, max-age=31536000, immutable",
			},
		});
	} catch (error) {
		console.error("Error serving file:", error);
		return new NextResponse("Internal server error", { status: 500 });
	}
}
