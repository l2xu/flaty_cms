import fs from "fs/promises";
import path from "path";
import type { MediaFile } from "@/types/media";

/**
 * Sanitize filename to prevent XSS and directory traversal
 * (Copied from upload.ts to avoid importing sharp in client components)
 */
function sanitizeFilename(filename: string): string {
	// Remove any path components
	const basename = path.basename(filename);

	// Remove or replace dangerous characters
	return basename
		.replace(/[^a-zA-Z0-9._-]/g, "-") // Replace special chars with dash
		.replace(/\.+/g, ".") // Collapse multiple dots
		.replace(/-+/g, "-") // Collapse multiple dashes
		.substring(0, 255); // Limit length
}

/**
 * Get file type from extension
 */
function getFileType(filename: string): string {
	const ext = path.extname(filename).toLowerCase();
	const mimeTypes: Record<string, string> = {
		".jpg": "image/jpeg",
		".jpeg": "image/jpeg",
		".png": "image/png",
		".webp": "image/webp",
		".gif": "image/gif",
		".svg": "image/svg+xml",
		".pdf": "application/pdf",
	};
	return mimeTypes[ext] || "application/octet-stream";
}

/**
 * Check if file is an image
 */
function isImageFile(type: string): boolean {
	return type.startsWith("image/");
}

/**
 * Extract timestamp from filename (format: {timestamp}-{name}.{ext})
 */
function extractTimestamp(filename: string): number {
	const match = filename.match(/^(\d+)-/);
	return match ? parseInt(match[1], 10) : 0;
}

/**
 * Get all media files from uploads directory
 */
export async function getMediaFiles(): Promise<MediaFile[]> {
	const uploadDir = path.join(process.cwd(), "content", "media", "uploads");

	try {
		// Ensure directory exists
		await fs.mkdir(uploadDir, { recursive: true });

		// Read directory
		const files = await fs.readdir(uploadDir);

		// Filter out .gitkeep and hidden files
		const validFiles = files.filter(
			(file) => !file.startsWith(".") && file !== ".gitkeep",
		);

		// Get file stats and metadata
		const mediaFiles = await Promise.all(
			validFiles.map(async (filename) => {
				const filePath = path.join(uploadDir, filename);
				const stats = await fs.stat(filePath);
				const type = getFileType(filename);
				const timestamp = extractTimestamp(filename);

				return {
					filename,
					url: `/api/media/serve/${filename}`,
					size: stats.size,
					type,
					createdAt: timestamp
						? new Date(timestamp).toISOString()
						: stats.birthtime.toISOString(),
					isImage: isImageFile(type),
				};
			}),
		);

		return mediaFiles;
	} catch (error) {
		console.error("Error reading media files:", error);
		return [];
	}
}

/**
 * Get single media file by filename
 */
export async function getMediaFile(
	filename: string,
): Promise<MediaFile | null> {
	const uploadDir = path.join(process.cwd(), "content", "media", "uploads");
	const filePath = path.join(uploadDir, filename);

	try {
		const stats = await fs.stat(filePath);
		const type = getFileType(filename);
		const timestamp = extractTimestamp(filename);

		return {
			filename,
			url: `/api/media/serve/${filename}`,
			size: stats.size,
			type,
			createdAt: timestamp
				? new Date(timestamp).toISOString()
				: stats.birthtime.toISOString(),
			isImage: isImageFile(type),
		};
	} catch (error) {
		return null;
	}
}

/**
 * Delete media file
 */
export async function deleteMediaFile(filename: string): Promise<boolean> {
	const uploadDir = path.join(process.cwd(), "content", "media", "uploads");
	const filePath = path.join(uploadDir, filename);

	try {
		await fs.unlink(filePath);
		return true;
	} catch (error) {
		console.error("Error deleting media file:", error);
		return false;
	}
}

/**
 * Rename media file
 */
export async function renameMediaFile(
	oldFilename: string,
	newFilename: string,
): Promise<{ success: boolean; newFilename?: string; error?: string }> {
	const uploadDir = path.join(process.cwd(), "content", "media", "uploads");
	const oldPath = path.join(uploadDir, oldFilename);

	// Sanitize new filename
	const sanitized = sanitizeFilename(newFilename);

	// Keep the timestamp prefix from the old filename
	const timestamp = extractTimestamp(oldFilename);
	const ext = path.extname(sanitized) || path.extname(oldFilename);
	const nameWithoutExt = path.basename(sanitized, path.extname(sanitized));

	const finalFilename = timestamp
		? `${timestamp}-${nameWithoutExt}${ext}`
		: sanitized;

	const newPath = path.join(uploadDir, finalFilename);

	try {
		// Check if old file exists
		await fs.access(oldPath);

		// Check if new filename already exists
		try {
			await fs.access(newPath);
			return {
				success: false,
				error: "A file with this name already exists",
			};
		} catch {
			// File doesn't exist, we can proceed
		}

		// Rename the file
		await fs.rename(oldPath, newPath);

		return {
			success: true,
			newFilename: finalFilename,
		};
	} catch (error) {
		console.error("Error renaming media file:", error);
		return {
			success: false,
			error: "Failed to rename file",
		};
	}
}
