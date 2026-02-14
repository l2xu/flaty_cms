import { NextRequest } from "next/server";
import { getPostById, savePost } from "@/lib/content";
import {
	successResponse,
	errorResponse,
	notFoundResponse,
} from "@/lib/api-response";
import { requireAuth, unauthorizedResponse } from "@/lib/auth-helpers";
import { Post } from "@/types/post";

/**
 * POST /api/posts/[id]/publish
 * Publish a post (set status to 'published' and update publishedAt timestamp)
 * Triggers a webhook to notify external systems (e.g., CI/CD for rebuilds)
 * Requires authentication
 */
export async function POST(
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

		// Check if already published
		if (existingPost.status === "published") {
			return successResponse({
				post: existingPost,
				message: "Post is already published",
			});
		}

		// Update post to published status
		const now = new Date().toISOString();
		const publishedPost: Post = {
			...existingPost,
			status: "published",
			publishedAt: now,
			updatedAt: now,
		};

		// Save to file system
		await savePost(publishedPost);

		return successResponse({
			post: publishedPost,
			message: "Post published successfully",
		});
	} catch (error) {
		if (error instanceof Error && error.name === "AuthError") {
			return unauthorizedResponse();
		}
		console.error("Error publishing post:", error);
		return errorResponse("Failed to publish post", 500);
	}
}
