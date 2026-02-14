import crypto from "crypto";

/**
 * Webhook Event Types
 */
export enum WebhookEvent {
	POST_PUBLISHED = "post.published",
	POST_UNPUBLISHED = "post.unpublished",
	POST_DELETED = "post.deleted",
}

/**
 * Webhook Payload Structure
 */
interface WebhookPayload {
	event: WebhookEvent;
	timestamp: string;
	data: any;
}

/**
 * Generate HMAC SHA256 signature for webhook payload
 */
function generateSignature(payload: WebhookPayload, secret: string): string {
	const payloadString = JSON.stringify(payload);
	const signature = crypto
		.createHmac("sha256", secret)
		.update(payloadString)
		.digest("hex");
	return `sha256=${signature}`;
}

/**
 * Trigger a webhook with the specified event and data
 *
 * @param event - The webhook event type
 * @param data - The event data (e.g., post information)
 *
 * This function is non-blocking and will not throw errors.
 * Errors are logged to the console.
 */
export async function triggerWebhook(
	event: WebhookEvent,
	data: any,
): Promise<void> {
	// Check if webhook is configured
	const webhookUrl = process.env.WEBHOOK_URL;
	const webhookSecret = process.env.WEBHOOK_SECRET;

	if (!webhookUrl) {
		console.log("Webhook not configured (WEBHOOK_URL missing). Skipping...");
		return;
	}

	if (!webhookSecret) {
		console.warn(
			"Webhook secret not configured (WEBHOOK_SECRET missing). Webhook will be sent without signature.",
		);
	}

	try {
		// Construct payload
		const payload: WebhookPayload = {
			event,
			timestamp: new Date().toISOString(),
			data,
		};

		// Generate signature if secret is available
		const signature = webhookSecret
			? generateSignature(payload, webhookSecret)
			: "";

		// Prepare headers
		const headers: Record<string, string> = {
			"Content-Type": "application/json",
			"X-Webhook-Event": event,
		};

		if (signature) {
			headers["X-Webhook-Signature"] = signature;
		}

		// Send webhook
		console.log(`[Webhook] Triggering ${event} to ${webhookUrl}`);
		const response = await fetch(webhookUrl, {
			method: "POST",
			headers,
			body: JSON.stringify(payload),
		});

		if (!response.ok) {
			console.error(
				`[Webhook] Failed with status ${response.status}: ${response.statusText}`,
			);
		} else {
			console.log(`[Webhook] Successfully triggered ${event}`);
		}
	} catch (error) {
		console.error(`[Webhook] Error triggering ${event}:`, error);
	}
}

/**
 * Trigger webhook for post published event
 */
export function triggerPostPublished(post: {
	id: string;
	title: string;
	publishedAt?: string;
}): Promise<void> {
	return triggerWebhook(WebhookEvent.POST_PUBLISHED, {
		id: post.id,
		title: post.title,
		publishedAt: post.publishedAt,
	});
}

/**
 * Trigger webhook for post unpublished event
 */
export function triggerPostUnpublished(post: {
	id: string;
	title: string;
}): Promise<void> {
	return triggerWebhook(WebhookEvent.POST_UNPUBLISHED, {
		id: post.id,
		title: post.title,
	});
}

/**
 * Trigger webhook for post deleted event
 */
export function triggerPostDeleted(post: {
	id: string;
	title: string;
}): Promise<void> {
	return triggerWebhook(WebhookEvent.POST_DELETED, {
		id: post.id,
		title: post.title,
	});
}
