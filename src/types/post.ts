/**
 * Post Status
 * - draft: Post is being worked on
 * - published: Post is live and visible
 */
export type PostStatus = "draft" | "published";

/**
 * Eintrag eines Inhaltstyps (Beitrag, Person im Team, Termin …).
 * Eigene Felder aus config.php stehen unter „fields“.
 */
export interface Post {
	/** Unique identifier (UUID, bei einzelnen Inhalten „single-<typ>“) */
	id: string;

	/** Inhaltstyp, z. B. „posts“ oder „team“ */
	type?: string;

	/** Eigene Felder des Inhaltstyps */
	fields?: Record<string, unknown>;

	/** Position bei eigener Reihenfolge ('sort' => 'manual') */
	order?: number;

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

	/** Alternativtext des Titelbilds (für Screenreader und Suchmaschinen) */
	featuredImageAlt?: string;

	/** Name der Person, die zuletzt gespeichert hat */
	updatedBy?: string;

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

/** Eintrag in der Versionsliste (ohne Inhalt) */
export interface PostVersionSummary {
	id: string;
	savedAt: string;
	savedBy: string;
	status: PostStatus;
	title: string;
	words: number;
}

/** Eine gesicherte Version mit Inhalt */
export interface PostVersion {
	id: string;
	createdAt: string;
	savedAt: string;
	savedBy: string;
	post: Partial<Post>;
}

/** Eintrag im Papierkorb */
export interface TrashItem {
	id: string;
	type: string;
	title: string;
	slug: string;
	status: PostStatus;
	excerpt: string;
	featuredImage: string;
	updatedAt: string;
	deletedAt: string;
	deletedBy: string;
	/** Wann der Eintrag automatisch endgültig gelöscht wird (null = nie) */
	purgeAt: string | null;
}

export interface TagCount {
	name: string;
	count: number;
}
