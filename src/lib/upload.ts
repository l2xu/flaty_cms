import fs from "fs/promises";
import path from "path";
import sharp from "sharp";

/**
 * Media upload configuration
 */
export const UPLOAD_CONFIG = {
	maxFileSize: 10 * 1024 * 1024, // 10MB
	allowedMimeTypes: [
		"image/jpeg",
		"image/png",
		"image/webp",
		"image/gif",
		"image/svg+xml",
		"application/pdf",
	],
	allowedExtensions: [".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg", ".pdf"],
	// Image processing settings
	maxImageWidth: 1500,
	webpQuality: 85,
	processableImageTypes: ["image/jpeg", "image/png", "image/webp"],
} as const;

/**
 * Uploaded file metadata
 */
export interface UploadedFile {
	filename: string;
	url: string;
	size: number;
	type: string;
}

/**
 * Validate file type and size
 */
export function validateFile(file: File): { valid: boolean; error?: string } {
	// Check file size
	if (file.size > UPLOAD_CONFIG.maxFileSize) {
		return {
			valid: false,
			error: `File size exceeds ${UPLOAD_CONFIG.maxFileSize / 1024 / 1024}MB limit`,
		};
	}

	// Check MIME type
	if (!UPLOAD_CONFIG.allowedMimeTypes.includes(file.type as any)) {
		return {
			valid: false,
			error: `File type ${file.type} is not allowed`,
		};
	}

	// Check file extension
	const ext = path.extname(file.name).toLowerCase();
	if (!UPLOAD_CONFIG.allowedExtensions.includes(ext as any)) {
		return {
			valid: false,
			error: `File extension ${ext} is not allowed`,
		};
	}

	return { valid: true };
}

/**
 * Sanitize filename to prevent XSS and directory traversal
 */
export function sanitizeFilename(filename: string): string {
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
 * Generate unique filename with timestamp
 */
export function generateFilename(
	originalFilename: string,
	forceExtension?: string,
): string {
	const sanitized = sanitizeFilename(originalFilename);
	const timestamp = Date.now();
	const ext = forceExtension || path.extname(sanitized);
	const nameWithoutExt = path.basename(sanitized, path.extname(sanitized));

	return `${timestamp}-${nameWithoutExt}${ext}`;
}

/**
 * Check if file should be processed as image
 */
function shouldProcessImage(mimeType: string): boolean {
	return UPLOAD_CONFIG.processableImageTypes.includes(mimeType as any);
}

/**
 * Process image: resize and convert to WebP
 */
async function processImage(buffer: Buffer): Promise<Buffer> {
	try {
		const image = sharp(buffer);
		const metadata = await image.metadata();

		// Resize if wider than max width
		let processedImage = image;
		if (metadata.width && metadata.width > UPLOAD_CONFIG.maxImageWidth) {
			processedImage = processedImage.resize({
				width: UPLOAD_CONFIG.maxImageWidth,
				height: undefined, // Auto-calculate to maintain aspect ratio
				fit: "inside",
				withoutEnlargement: true,
			});
		}

		// Convert to WebP with quality setting
		const webpBuffer = await processedImage
			.webp({ quality: UPLOAD_CONFIG.webpQuality })
			.toBuffer();

		return webpBuffer;
	} catch (error) {
		console.error("Error processing image:", error);
		throw new Error("Failed to process image");
	}
}

/**
 * Save uploaded file to disk
 */
export async function saveUploadedFile(file: File): Promise<UploadedFile> {
	const uploadDir = path.join(process.cwd(), "content", "media", "uploads");

	// Ensure upload directory exists
	await fs.mkdir(uploadDir, { recursive: true });

	// Convert File to Buffer
	const arrayBuffer = await file.arrayBuffer();
	let buffer: Buffer = Buffer.from(arrayBuffer);

	// Determine if we should process this image
	const shouldProcess = shouldProcessImage(file.type);
	let finalFilename: string;
	let finalSize: number;
	let finalType: string;

	if (shouldProcess) {
		// Process image: resize and convert to WebP
		const processedBuffer = await processImage(buffer);
		buffer = processedBuffer;
		finalFilename = generateFilename(file.name, ".webp");
		finalType = "image/webp";
		finalSize = buffer.length;
	} else {
		// Save file as-is (PDF, SVG, GIF)
		finalFilename = generateFilename(file.name);
		finalType = file.type;
		finalSize = file.size;
	}

	const filePath = path.join(uploadDir, finalFilename);

	// Write file to disk
	await fs.writeFile(filePath, buffer);

	// Return file metadata
	return {
		filename: finalFilename,
		url: `/api/media/serve/${finalFilename}`,
		size: finalSize,
		type: finalType,
	};
}

/**
 * Delete uploaded file
 */
export async function deleteUploadedFile(filename: string): Promise<void> {
	const uploadDir = path.join(process.cwd(), "content", "media", "uploads");
	const filePath = path.join(uploadDir, filename);

	try {
		await fs.unlink(filePath);
	} catch (error) {
		// File doesn't exist or already deleted
		console.error("Error deleting file:", error);
	}
}
