/**
 * Post Status
 * - draft: Post is being worked on
 * - published: Post is live and visible
 */
export type PostStatus = "draft" | "published";

/**
 * Main Post Type
 * Represents a blog post in the CMS
 */
export interface Post {
	/** Unique identifier (slug or UUID) */
	id: string;

	/** Post title */
	title: string;

	/** URL-friendly version of title */
	slug: string;

	/** Main content (HTML from TipTap editor) */
	content: string;

	/** Optional short summary */
	excerpt?: string;

	/** Author name */
	author: string;

	/** Current status */
	status: PostStatus;

	/** ISO 8601 timestamp when published */
	publishedAt?: string;

	/** ISO 8601 timestamp of last update */
	updatedAt: string;

	/** ISO 8601 timestamp of creation */
	createdAt: string;

	/** Path to featured/header image */
	featuredImage?: string;

	/** Array of tags for categorization */
	tags?: string[];

	/** Manual publication date (ISO 8601, overrides publishedAt for display) */
	date?: string;

	/** SEO meta title (falls back to title if empty) */
	metaTitle?: string;

	/** SEO meta description */
	metaDescription?: string;

	/** SEO keywords */
	keywords?: string[];

	/** Open Graph title (falls back to metaTitle or title if empty) */
	ogTitle?: string;

	/** Open Graph description (falls back to metaDescription if empty) */
	ogDescription?: string;

	/** Open Graph image URL */
	ogImage?: string;

	/** Custom metadata fields */
	metadata?: Record<string, any>;
}

/**
 * Partial Post for creation
 */
export type CreatePostInput = Pick<Post, "title" | "content"> &
	Partial<Omit<Post, "id" | "createdAt" | "updatedAt">>;

/**
 * Partial Post for updates
 */
export type UpdatePostInput = Partial<Omit<Post, "id" | "createdAt">>;
