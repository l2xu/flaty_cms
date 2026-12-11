/**
 * Media file information
 */
export interface MediaFile {
	filename: string;
	url: string;
	size: number;
	type: string;
	createdAt: string;
	isImage: boolean;
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
	if (bytes === 0) return "0 B";

	const units = ["B", "KB", "MB", "GB"];
	const k = 1024;
	const i = Math.floor(Math.log(bytes) / Math.log(k));

	return `${(bytes / Math.pow(k, i)).toFixed(1).replace(".", ",")} ${units[i]}`;
}

/**
 * Format date for display
 */
export function formatDate(dateString: string): string {
	const date = new Date(dateString);
	const now = new Date();
	const diffInMs = now.getTime() - date.getTime();
	const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

	if (diffInDays === 0) {
		return "Heute";
	} else if (diffInDays === 1) {
		return "Gestern";
	} else if (diffInDays < 7) {
		return `vor ${diffInDays} Tagen`;
	} else {
		return date.toLocaleDateString("de-DE", {
			year: "numeric",
			month: "short",
			day: "numeric",
		});
	}
}
