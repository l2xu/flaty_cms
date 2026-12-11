import { z } from "zod";

/**
 * Post Status Schema
 */
export const postStatusSchema = z.enum(["draft", "published"]);

/**
 * Schema for creating a new post
 * Client sends minimal data, server generates id, slug, timestamps
 */
export const createPostSchema = z.object({
	title: z.string().trim().min(1, "Bitte einen Titel eingeben").max(200, "Titel zu lang (max. 200 Zeichen)"),
	slug: z.string().max(120, "Slug zu lang (max. 120 Zeichen)").optional(),
	content: z.string().min(1, "Bitte Inhalt eingeben"),
	author: z.string().max(100).optional(),
	excerpt: z.string().max(500, "Auszug zu lang (max. 500 Zeichen)").optional(),
	status: postStatusSchema,
	featuredImage: z.string().optional(),
	featuredImageAlt: z.string().max(300, "Alternativtext zu lang (max. 300 Zeichen)").optional(),
	tags: z.array(z.string()).optional(),
	date: z.string().optional(),
	metaTitle: z
		.string()
		.max(70, "Meta-Titel zu lang (max. 70 Zeichen)")
		.optional(),
	metaDescription: z
		.string()
		.max(160, "Meta-Description zu lang (max. 160 Zeichen)")
		.optional(),
	keywords: z.array(z.string()).optional(),
	ogTitle: z.string().max(95, "OG-Titel zu lang (max. 95 Zeichen)").optional(),
	ogDescription: z
		.string()
		.max(200, "OG-Description zu lang (max. 200 Zeichen)")
		.optional(),
	ogImage: z.string().optional(),
	metadata: z.record(z.string(), z.any()).optional(),
});

/**
 * Schema for updating an existing post
 * All fields are optional except id cannot be changed
 */
export const updatePostSchema = z.object({
	title: z.string().min(1).max(200).optional(),
	slug: z.string().max(120).optional(),
	content: z.string().min(1).optional(),
	author: z.string().max(100).optional(),
	excerpt: z.string().max(500).optional(),
	status: postStatusSchema.optional(),
	featuredImage: z.string().optional(),
	featuredImageAlt: z.string().max(300).optional(),
	tags: z.array(z.string()).optional(),
	date: z.string().optional(),
	metaTitle: z.string().max(70).optional(),
	metaDescription: z.string().max(160).optional(),
	keywords: z.array(z.string()).optional(),
	ogTitle: z.string().max(95).optional(),
	ogDescription: z.string().max(200).optional(),
	ogImage: z.string().optional(),
	metadata: z.record(z.string(), z.any()).optional(),
});

/**
 * Schema for the complete post (used for validation of full post object)
 */
export const postSchema = z.object({
	id: z.string(),
	title: z.string().min(1).max(200),
	slug: z.string(),
	content: z.string(),
	excerpt: z.string().optional(),
	author: z.string(),
	status: postStatusSchema,
	publishedAt: z.string().optional(),
	updatedAt: z.string(),
	createdAt: z.string(),
	featuredImage: z.string().optional(),
	featuredImageAlt: z.string().max(300).optional(),
	tags: z.array(z.string()).optional(),
	date: z.string().optional(),
	metaTitle: z.string().max(70).optional(),
	metaDescription: z.string().max(160).optional(),
	keywords: z.array(z.string()).optional(),
	ogTitle: z.string().max(95).optional(),
	ogDescription: z.string().max(200).optional(),
	ogImage: z.string().optional(),
	metadata: z.record(z.string(), z.any()).optional(),
});

/**
 * Type exports for use in components
 */
export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
export type PostValidated = z.infer<typeof postSchema>;
