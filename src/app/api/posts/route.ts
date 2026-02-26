import { NextRequest } from "next/server";
import { getAllPosts, savePost, generateSlug } from "@/lib/content";
import { createPostSchema } from "@/lib/validation";
import {
	successResponse,
	errorResponse,
	validationErrorResponse,
} from "@/lib/api-response";
import { requireAuth, unauthorizedResponse } from "@/lib/auth-helpers";
import { Post, PostStatus } from "@/types/post";
import { randomUUID } from "crypto";

/**
 * GET /api/posts
 * Get all posts, optionally filtered by status
 * Requires authentication
 */
export async function GET(request: NextRequest) {
	try {
		// Check authentication
		await requireAuth();

		const { searchParams } = new URL(request.url);
		const statusFilter = searchParams.get("status") as PostStatus | null;

		let posts = await getAllPosts();

		// Filter by status if provided
		if (
			statusFilter &&
			(statusFilter === "draft" || statusFilter === "published")
		) {
			posts = posts.filter((post) => post.status === statusFilter);
		}

		return successResponse(posts);
	} catch (error) {
		if (error instanceof Error && error.name === "AuthError") {
			return unauthorizedResponse();
		}
		console.error("Error fetching posts:", error);
		return errorResponse("Failed to fetch posts", 500);
	}
}

/**
 * POST /api/posts
 * Create a new post
 * Requires authentication
 */
export async function POST(request: NextRequest) {
	try {
		// Check authentication
		await requireAuth();

		const body = await request.json();

		// Validate request body
		const validation = createPostSchema.safeParse(body);
		if (!validation.success) {
			return validationErrorResponse(validation.error);
		}

		const data = validation.data;

		// Generate ID and slug
		const id = randomUUID();
		const slug = generateSlug(data.title);
		const now = new Date().toISOString();

		// Create post object
		const newPost: Post = {
			id,
			title: data.title,
			slug,
			content: data.content,
			excerpt: data.excerpt,
			author: data.author ?? "Katrin Fritsche",
			status: data.status || "draft",
			publishedAt: data.status === "published" ? now : undefined,
			createdAt: now,
			updatedAt: now,
			featuredImage: data.featuredImage,
			tags: data.tags,
			metadata: data.metadata,
		};

		// Save to file system
		await savePost(newPost);

		return successResponse(newPost, 201);
	} catch (error) {
		if (error instanceof Error && error.name === "AuthError") {
			return unauthorizedResponse();
		}
		console.error("Error creating post:", error);
		return errorResponse("Failed to create post", 500);
	}
}
