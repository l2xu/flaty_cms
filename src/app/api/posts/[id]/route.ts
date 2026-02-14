import { NextRequest } from "next/server";
import { getPostById, savePost, deletePost, generateSlug } from "@/lib/content";
import { updatePostSchema } from "@/lib/validation";
import {
	successResponse,
	errorResponse,
	validationErrorResponse,
	notFoundResponse,
} from "@/lib/api-response";
import { requireAuth, unauthorizedResponse } from "@/lib/auth-helpers";
import { Post } from "@/types/post";

/**
 * GET /api/posts/[id]
 * Get a single post by ID
 * Requires authentication
 */
export async function GET(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	try {
		// Check authentication
		await requireAuth();

		const { id } = await params;
		const post = await getPostById(id);

		if (!post) {
			return notFoundResponse("Post");
		}

		return successResponse(post);
	} catch (error) {
		if (error instanceof Error && error.name === "AuthError") {
			return unauthorizedResponse();
		}
		console.error("Error fetching post:", error);
		return errorResponse("Failed to fetch post", 500);
	}
}

/**
 * PATCH /api/posts/[id]
 * Update an existing post
 * Requires authentication
 */
export async function PATCH(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	try {
		// Check authentication
		await requireAuth();

		const { id } = await params;
		const existingPost = await getPostById(id);

		if (!existingPost) {
			return notFoundResponse("Post");
		}

		const body = await request.json();

		// Validate request body
		const validation = updatePostSchema.safeParse(body);
		if (!validation.success) {
			return validationErrorResponse(validation.error);
		}

		const updates = validation.data;

		// Create updated post
		const updatedPost: Post = {
			...existingPost,
			...updates,
			// Regenerate slug if title changed
			slug: updates.title ? generateSlug(updates.title) : existingPost.slug,
			updatedAt: new Date().toISOString(),
			// Preserve ID - never allow changing it
			id: existingPost.id,
		};

		// Save to file system
		await savePost(updatedPost);

		return successResponse(updatedPost);
	} catch (error) {
		if (error instanceof Error && error.name === "AuthError") {
			return unauthorizedResponse();
		}
		console.error("Error updating post:", error);
		return errorResponse("Failed to update post", 500);
	}
}

/**
 * DELETE /api/posts/[id]
 * Delete a post
 * Requires authentication
 */
export async function DELETE(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	try {
		// Check authentication
		await requireAuth();

		const { id } = await params;
		const existingPost = await getPostById(id);

		if (!existingPost) {
			return notFoundResponse("Post");
		}

		const success = await deletePost(id);

		if (!success) {
			return errorResponse("Failed to delete post", 500);
		}

		return successResponse({ id, deleted: true });
	} catch (error) {
		if (error instanceof Error && error.name === "AuthError") {
			return unauthorizedResponse();
		}
		console.error("Error deleting post:", error);
		return errorResponse("Failed to delete post", 500);
	}
}
