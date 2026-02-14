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
