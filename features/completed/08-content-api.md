# Content API (Public)

**Status:** ✅ Completed  
**Priority:** P1  
**Estimated Time:** 2 hours  
**Actual Time:** ~2 hours  
**Completed:** 14. Februar 2026

## Beschreibung

Öffentliche Read-Only API für den externen Abruf von veröffentlichten Posts während des Build-Prozesses.

## Endpoints

### GET `/api/content`

Alle veröffentlichten Posts

**Query Parameters:**

- `status=published` (default)
- `limit=10` (optional)
- `offset=0` (optional)

**Response:**

```json
{
  "success": true,
  "data": {
    "posts": [ ... ],
    "total": 42,
    "limit": 10,
    "offset": 0
  }
}
```

### GET `/api/content/[slug]`

Einzelner Post per Slug

**Response:**

```json
{
  "success": true,
  "data": {
    "id": "my-first-post",
    "title": "My First Post",
    "content": "...",
    "publishedAt": "2024-02-14T12:00:00Z",
    ...
  }
}
```

## Authentication

### Option A: API Key (Empfohlen)

```env
CONTENT_API_KEY=secret-api-key-123
```

**Request:**

```
Authorization: Bearer secret-api-key-123
```

### Option B: Öffentlich (kein Auth)

- Nur für wirklich öffentliche Inhalte
- Einfacher für externe Builds

**Empfehlung:** Option A für mehr Kontrolle

## Technische Details

### Filter

- Nur `status === 'published'` Posts
- Sortierung nach `publishedAt` (neueste zuerst)

### Response Format

```ts
interface ContentAPIResponse {
	success: boolean;
	data: {
		posts: Post[];
		total: number;
		limit: number;
		offset: number;
	};
}
```

## Dateien zu erstellen

- `src/app/api/content/route.ts`
- `src/app/api/content/[slug]/route.ts`
- `src/lib/auth-api.ts` (API Key Validation)
- `src/middleware.ts` (für API Auth)

## CORS Configuration

```ts
export async function GET(request: Request) {
	const response = NextResponse.json(data);

	// Allow external access
	response.headers.set("Access-Control-Allow-Origin", "*");
	response.headers.set("Access-Control-Allow-Methods", "GET");

	return response;
}
```

## Usage im Build Process

```bash
# In deinem externen CI/CD
curl -H "Authorization: Bearer API_KEY" \
  https://cms.domain.com/api/content > posts.json
```

## Caching

### Response Headers

```
Cache-Control: public, max-age=60, s-maxage=300
ETag: "hash-of-content"
```

### Revalidation

- On-Demand Revalidation via Webhook
- Time-based (60s)

## Nice-to-have

- RSS Feed Generation
- Sitemap.xml Generation
- GraphQL API (statt REST)
- Incremental Updates (nur geänderte Posts)

---

## Implementation Details

### Implementierte Features

✅ **API Key Authentication (Option A)**

- Environment variable `CONTENT_API_KEY` für sichere API-Schlüssel
- Bearer Token Authentication im Authorization Header
- Timing-safe String-Vergleich gegen Timing-Angriffe
- 401 Unauthorized bei ungültigen/fehlenden API Keys

✅ **Zwei API Endpoints**

- `GET /api/content` - Liste aller veröffentlichten Posts mit Pagination
- `GET /api/content/[slug]` - Einzelner Post per Slug
- Nur Posts mit `status: 'published'` werden zurückgegeben

✅ **Pagination Support**

- Query Parameter: `limit` (1-100, Standard: alle Posts)
- Query Parameter: `offset` (ab 0, Standard: 0)
- Response enthält: `posts`, `total`, `limit`, `offset`

✅ **CORS Headers**

- `Access-Control-Allow-Origin: *` für externen Zugriff
- `Access-Control-Allow-Methods: GET, OPTIONS`
- `Access-Control-Allow-Headers: Authorization, Content-Type`
- OPTIONS Handler für Preflight Requests

✅ **Caching Implementation**

- Cache-Control Header: `public, max-age=60, s-maxage=300, stale-while-revalidate=600`
- ETag Generation basierend auf Post-Count und Update-Timestamp
- HTTP 304 Not Modified Support bei If-None-Match Header

✅ **Security Features**

- Security Headers via Middleware (`X-Content-Type-Options`, `X-Frame-Options`, `X-XSS-Protection`)
- Nur veröffentlichte Posts abrufbar (Drafts ausgeschlossen)
- Timing-safe API Key Vergleich

### Erstellte Dateien

1. **src/lib/content.ts** (erweitert)
   - `getPublishedPosts(limit?, offset?)` - Pagination für veröffentlichte Posts
   - `getPostBySlug(slug)` - Post per Slug abrufen

2. **src/lib/auth-api.ts** (neu)
   - `validateApiKey(request)` - API Key Validation
   - `timingSafeEqual()` - Timing-safe String-Vergleich
   - `extractApiKey(request)` - API Key Extraktion

3. **src/app/api/content/route.ts** (neu)
   - GET Handler mit Pagination
   - OPTIONS Handler für CORS
   - ETag Generation und 304 Support

4. **src/app/api/content/[slug]/route.ts** (neu)
   - GET Handler für einzelnen Post
   - OPTIONS Handler für CORS
   - ETag Generation und 304 Support

5. **src/middleware.ts** (neu)
   - Security Headers für API Routes
   - Matcher für relevante Routen

### Environment Variables

Required in `.env.local`:

```env
CONTENT_API_KEY=your-secret-api-key-here
```

### Usage Beispiele

**List all published posts:**

```bash
curl -H "Authorization: Bearer your-api-key" \
  "https://cms.domain.com/api/content"
```

**With pagination:**

```bash
curl -H "Authorization: Bearer your-api-key" \
  "https://cms.domain.com/api/content?limit=10&offset=0"
```

**Get single post by slug:**

```bash
curl -H "Authorization: Bearer your-api-key" \
  "https://cms.domain.com/api/content/my-first-post"
```

**Response with caching:**

```bash
# First request - gets full response with ETag
curl -i -H "Authorization: Bearer your-api-key" \
  "https://cms.domain.com/api/content"

# Second request with ETag - gets 304 Not Modified
curl -i -H "Authorization: Bearer your-api-key" \
     -H "If-None-Match: \"42-1708123456789\"" \
  "https://cms.domain.com/api/content"
```

### Integration mit externem CI/CD

**Beispiel: GitHub Actions Workflow**

```yaml
name: Build Website
on:
  repository_dispatch:
    types: [post-published]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Fetch content from CMS
        run: |
          curl -H "Authorization: Bearer ${{ secrets.CMS_API_KEY }}" \
            "${{ secrets.CMS_URL }}/api/content" > content/posts.json

      - name: Build site
        run: npm run build
```

### Testing

**Test Authentication:**

```bash
# Should return 401
curl -i "https://cms.domain.com/api/content"

# Should return 200
curl -i -H "Authorization: Bearer correct-key" \
  "https://cms.domain.com/api/content"
```

**Test Pagination:**

```bash
curl -H "Authorization: Bearer your-api-key" \
  "https://cms.domain.com/api/content?limit=5&offset=0"
```

**Test Caching:**

```bash
# Get ETag from first response
ETAG=$(curl -s -i -H "Authorization: Bearer your-api-key" \
  "https://cms.domain.com/api/content" | grep -i etag | cut -d' ' -f2)

# Use ETag in second request
curl -i -H "Authorization: Bearer your-api-key" \
     -H "If-None-Match: $ETAG" \
  "https://cms.domain.com/api/content"
```
