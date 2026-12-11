/**
 * Editor utility functions
 */

import type { Editor } from "@tiptap/react";

/**
 * Calculate estimated reading time based on word count
 * Average reading speed: 200-250 words per minute
 * @param wordCount Number of words in the content
 * @returns Estimated reading time in minutes
 */
export function calculateReadingTime(wordCount: number): number {
	const wordsPerMinute = 225; // Average reading speed
	const minutes = Math.ceil(wordCount / wordsPerMinute);
	return Math.max(1, minutes); // Minimum 1 minute
}

/**
 * Format reading time for display
 * @param minutes Reading time in minutes
 * @returns Formatted string (e.g., "ca. 5 Min. Lesezeit")
 */
export function formatReadingTime(minutes: number): string {
	return `ca. ${minutes} Min. Lesezeit`;
}

/**
 * Get editor statistics
 * @param editor TipTap editor instance
 * @returns Object with character count, word count, and reading time
 */
export function getEditorStats(editor: Editor | null) {
	if (!editor) {
		return {
			characters: 0,
			words: 0,
			readingTime: 0,
		};
	}

	const text = editor.getText();
	const characters = text.length;
	const words = text.split(/\s+/).filter((word) => word.length > 0).length;
	const readingTime = calculateReadingTime(words);

	return {
		characters,
		words,
		readingTime,
	};
}

/**
 * Check if the editor content is empty
 * @param editor TipTap editor instance
 * @returns true if editor is empty
 */
export function isEditorEmpty(editor: Editor | null): boolean {
	if (!editor) return true;
	return editor.isEmpty;
}

/**
 * Convert HTML to plain text (for excerpt generation)
 * @param html HTML content string
 * @returns Plain text string
 */
export function htmlToPlainText(html: string): string {
	if (!html) return "";

	// Remove HTML tags
	const text = html
		.replace(/<[^>]*>/g, " ") // Replace tags with spaces
		.replace(/&nbsp;/g, " ") // Replace non-breaking spaces
		.replace(/&amp;/g, "&") // Replace HTML entities
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.replace(/&quot;/g, '"')
		.replace(/&#39;/g, "'")
		.replace(/\s+/g, " ") // Normalize whitespace
		.trim();

	return text;
}
