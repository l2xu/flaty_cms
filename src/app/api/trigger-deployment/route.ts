import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/api-response";
import { triggerWebhook, WebhookEvent } from "@/lib/webhook";
import { getPublishedPosts } from "@/lib/content";

/**
 * POST /api/trigger-deployment
 * Manually trigger deployment webhook
 * This sends a webhook to the configured CI/CD system to rebuild the website
 */
export async function POST(request: NextRequest) {
	try {
		// Get count of published posts to include in webhook
		const publishedPosts = await getPublishedPosts();
		const count = publishedPosts.length;

		// Trigger webhook with deployment event
		await triggerWebhook(WebhookEvent.POST_PUBLISHED, {
			action: "manual_deployment_trigger",
			timestamp: new Date().toISOString(),
			publishedPostsCount: count,
		});

		return successResponse({
			message: "Deployment triggered successfully",
			publishedPostsCount: count,
		});
	} catch (error) {
		console.error("Error triggering deployment:", error);
		return errorResponse("Failed to trigger deployment", 500);
	}
}
