import fs from "fs/promises";
import path from "path";
import { Post } from "@/types/post";

/**
 * Content directory paths
 */
const CONTENT_DIR = path.join(process.cwd(), "content");
const POSTS_DIR = path.join(CONTENT_DIR, "posts");
const MEDIA_DIR = path.join(CONTENT_DIR, "media", "uploads");

/**
 * Ensure content directories exist
 */
async function ensureDirectories() {
	await fs.mkdir(POSTS_DIR, { recursive: true });
	await fs.mkdir(MEDIA_DIR, { recursive: true });
}

/**
 * Get all posts
 */
export async function getAllPosts(): Promise<Post[]> {
	try {
		await ensureDirectories();
		const files = await fs.readdir(POSTS_DIR);
		const jsonFiles = files.filter((file) => file.endsWith(".json"));

		const posts = await Promise.all(
			jsonFiles.map(async (file) => {
				const content = await fs.readFile(path.join(POSTS_DIR, file), "utf-8");
				return JSON.parse(content) as Post;
			}),
		);

		return posts.sort(
			(a, b) =>
				new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
		);
	} catch (error) {
		console.error("Error reading posts:", error);
		return [];
	}
}

/**
 * Get a single post by ID
 */
export async function getPostById(id: string): Promise<Post | null> {
	try {
		const filePath = path.join(POSTS_DIR, `${id}.json`);
		const content = await fs.readFile(filePath, "utf-8");
		return JSON.parse(content) as Post;
	} catch (error) {
		return null;
	}
}

/**
 * Save a post
 */
export async function savePost(post: Post): Promise<void> {
	await ensureDirectories();
	const filePath = path.join(POSTS_DIR, `${post.id}.json`);
	await fs.writeFile(filePath, JSON.stringify(post, null, 2), "utf-8");
}

/**
 * Delete a post
 */
export async function deletePost(id: string): Promise<boolean> {
	try {
		const filePath = path.join(POSTS_DIR, `${id}.json`);
		await fs.unlink(filePath);
		return true;
	} catch (error) {
		return false;
	}
}

/**
 * Generate a unique slug from title
 */
export function generateSlug(title: string): string {
	return title
		.toLowerCase()
		.trim()
		.replace(/[^\w\s-]/g, "")
		.replace(/[\s_-]+/g, "-")
		.replace(/^-+|-+$/g, "");
}

/**
 * Get published posts with pagination
 * @param limit - Maximum number of posts to return
 * @param offset - Number of posts to skip
 * @returns Object with posts array and total count
 */
export async function getPublishedPosts(
	limit?: number,
	offset?: number,
): Promise<{ posts: Post[]; total: number }> {
	try {
		const allPosts = await getAllPosts();

		// Filter only published posts
		const publishedPosts = allPosts.filter(
			(post) => post.status === "published",
		);

		// Sort by publishedAt (newest first)
		publishedPosts.sort((a, b) => {
			const dateA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
			const dateB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
			return dateB - dateA;
		});

		const total = publishedPosts.length;

		// Apply pagination if provided
		if (limit !== undefined || offset !== undefined) {
			const start = offset || 0;
			const end = limit !== undefined ? start + limit : undefined;
			const paginatedPosts = publishedPosts.slice(start, end);
			return { posts: paginatedPosts, total };
		}

		return { posts: publishedPosts, total };
	} catch (error) {
		console.error("Error reading published posts:", error);
		return { posts: [], total: 0 };
	}
}

/**
 * Find all posts that reference a specific media file.
 * Searches post.content (HTML) and post.featuredImage.
 */
export async function findPostsUsingMedia(
	filename: string,
): Promise<Array<{ id: string; title: string; slug: string; status: string }>> {
	const allPosts = await getAllPosts();

	return allPosts
		.filter((post) => {
			const inContent = post.content?.includes(filename) ?? false;
			const inFeatured = post.featuredImage?.includes(filename) ?? false;
			return inContent || inFeatured;
		})
		.map(({ id, title, slug, status }) => ({ id, title, slug, status }));
}

/**
 * Remove all references to a media file from every post.
 * - Strips <img> tags whose src contains the filename from post.content
 * - Clears post.featuredImage when it references the filename
 * Saves each affected post to disk.
 */
export async function removeMediaFromPosts(filename: string): Promise<void> {
	const allPosts = await getAllPosts();

	const updatedPosts = allPosts
		.filter((post) => {
			const inContent = post.content?.includes(filename) ?? false;
			const inFeatured = post.featuredImage?.includes(filename) ?? false;
			return inContent || inFeatured;
		})
		.map((post) => {
			// Remove <img> tags referencing the file from HTML content
			const updatedContent = post.content
				? post.content.replace(
						/<img[^>]*src="[^"]*\/([^"]*)"[^>]*\/?>/gi,
						(match, srcFilename) => {
							return srcFilename === filename ? "" : match;
						},
					)
				: post.content;

			// Clear featured image if it references this file
			const updatedFeaturedImage = post.featuredImage?.includes(filename)
				? undefined
				: post.featuredImage;

			return {
				...post,
				content: updatedContent,
				featuredImage: updatedFeaturedImage,
				updatedAt: new Date().toISOString(),
			};
		});

	await Promise.all(updatedPosts.map((post) => savePost(post)));
}

/**
 * Get a post by slug
 * @param slug - The post slug
 * @returns Post or null if not found
 */
export async function getPostBySlug(slug: string): Promise<Post | null> {
	try {
		const allPosts = await getAllPosts();
		return allPosts.find((post) => post.slug === slug) || null;
	} catch (error) {
		console.error("Error reading post by slug:", error);
		return null;
	}
}
