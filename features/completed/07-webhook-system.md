# Webhook System

**Status:** ✅ Completed  
**Priority:** P1  
**Estimated Time:** 2-3 hours  
**Actual Time:** ~1.5 hours

## Beschreibung

Webhook-System zum Triggern externer Build-Prozesse beim Veröffentlichen von Posts.

## Flow

```
User clicks "Publish"
  ↓
POST /api/posts/[id]/publish
  ↓
1. Update Post Status → published
2. Update publishedAt timestamp
3. Save to file
  ↓
4. Trigger Webhook → External CI/CD
  ↓
5. Return Success Response
```

## Webhook Configuration

### Environment Variables

```env
WEBHOOK_URL=https://build-service.com/webhook
WEBHOOK_SECRET=your-secret-key
```

### Webhook Payload

```json
{
	"event": "post.published",
	"timestamp": "2024-02-14T12:00:00Z",
	"post": {
		"id": "my-post-slug",
		"title": "My Post Title",
		"publishedAt": "2024-02-14T12:00:00Z"
	},
	"signature": "sha256-hex-signature"
}
```

## Security

### HMAC Signature

```ts
const signature = crypto
	.createHmac("sha256", WEBHOOK_SECRET)
	.update(JSON.stringify(payload))
	.digest("hex");
```

### Headers

```
X-Webhook-Signature: sha256=...
X-Webhook-Event: post.published
Content-Type: application/json
```

## Technische Details

### Webhook Service

```ts
export async function triggerWebhook(event: string, data: any) {
	if (!process.env.WEBHOOK_URL) return;

	const payload = { event, timestamp: new Date().toISOString(), data };
	const signature = generateSignature(payload);

	await fetch(process.env.WEBHOOK_URL, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"X-Webhook-Signature": signature,
			"X-Webhook-Event": event,
		},
		body: JSON.stringify(payload),
	});
}
```

### Error Handling

- Retry Logic (3x mit exponential backoff)
- Logging bei Fehlern
- Keine Blockierung bei Webhook-Fehler

## Dateien zu erstellen

- `src/lib/webhook.ts`
- `src/app/api/posts/[id]/publish/route.ts` (erweitern)

## Events

- `post.published` - Post wurde veröffentlicht
- `post.unpublished` - Post wurde auf Draft gesetzt
- `post.deleted` - Post wurde gelöscht

## Testing

### Webhook Test Endpoint

```
POST /api/webhook/test
```

### Local Testing

- Use ngrok oder lokalen Server
- Webhook.site für Debugging

## Nice-to-have

- Webhook History/Logs
- Retry Queue
- Multiple Webhooks
- Webhook Playground in UI
