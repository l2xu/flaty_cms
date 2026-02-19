# Project Instructions

This file contains global project information and conventions that apply across all features and components.

## Project Overview

**Flaty CMS** - A headless flat-file CMS for managing blog content.

### Purpose

- Allow customers to manage and publish their blog posts independently
- Store content as JSON/Markdown files (no database)
- Trigger webhooks on publish to rebuild external static sites
- Provide a simple, user-friendly admin interface
- Direct access: Root page (/) shows the post list - no separate dashboard needed

### Deployment Model

- **Single-tenant**: Each customer gets their own CMS instance
- **Single-user**: One authenticated user per instance (initially)
- **Containerized**: Docker-based deployment via Coolify on VPS
- **External Build**: Content is pulled by external CI/CD during website builds

## Tech Stack

### Frontend & Backend (Monorepo)

- **Next.js 15** (App Router) - Fullstack framework
- **TypeScript** - Type safety across the entire stack
- **shadcn/ui** - Component library
- **Tailwind CSS** - Styling

### CMS Features

- **TipTap** - Rich text editor for blog posts (✅ Implemented)
- **React Hook Form** + **Zod** - Form handling & validation
- **next-auth** (v5 / Auth.js) - Authentication

### Backend (Next.js API Routes)

- **Node.js File System API** - Flat file storage
- **Zod** - Schema validation
- **JWT/Session-based Auth** - User authentication

### File Storage Strategy

- Content stored as **JSON files** in `/content/posts/` directory
- Media files (images, PDFs) stored in `/content/media/`
- Each post has a unique ID (slug-based or UUID)

### DevOps

- **Docker** - Containerization
- **Coolify** - Deployment platform (on VPS)
- **GitHub** - Source control
- External CI/CD handles website rebuilds via webhook

## Architecture Decisions

### 1. Flat File vs Database

**Decision**: Flat file system with JSON storage  
**Rationale**:

- Simple backup and version control (Git-compatible)
- No database server needed (lower infrastructure costs)
- Perfect for static site generation workflows
- Sufficient performance for typical blog scale (<1000 posts)
- Easy to migrate or export data

### 2. Monorepo (Next.js Fullstack) vs Separate API

**Decision**: Next.js monorepo with API Routes  
**Rationale**:

- Single project to maintain and deploy
- Shared TypeScript types between frontend and backend
- Simpler deployment (one Docker container)
- Tiptap/editor runs in same context as API
- Suitable for single-tenant architecture

### 3. Content Structure

**Decision**: One JSON file per post + separate media directory  
**Format**:

```
/content
  /posts
    {post-slug}.json    # Contains: { id, title, content, author, publishedAt, status, ... }
  /media
    /uploads
      {timestamp}-{filename}.{ext}
```

**Rationale**:

- Simple to read/write via Node.js `fs` module
- Easy to parse for external builds
- Flat structure = fast lookups
- Media separated for better organization

### 4. Webhook Strategy

**Flow**:

1. User clicks "Publish" in CMS UI
2. Next.js API route saves/updates JSON file
3. API sends POST request to configured webhook URL
4. External CI/CD receives webhook and triggers rebuild
5. Build process fetches content via:
   - Option A: Git pull (if content is committed)
   - Option B: HTTP API endpoint (GET `/api/content`)

**Decision**: Provide HTTP API endpoint for content retrieval  
**Rationale**: More flexible than Git commits for every post change

### 5. Authentication

**Decision**: Simple session-based auth (next-auth v5)  
**Rationale**:

- Single user per instance = no complex RBAC needed
- Can be extended later for multi-user support
- Secure, battle-tested solution

### 6. Media Upload Strategy

**Decision**: Store locally in Docker volume (initially)  
**Future Enhancement**: S3-compatible storage (optional)  
**Rationale**:

- Keep it simple for MVP
- Docker volumes persist data across container restarts
- Easy to migrate to S3/CDN later if needed

## Conventions & Standards

### Code Style

- **TypeScript strict mode** enabled
- **ESLint** + **Prettier** for consistent formatting
- Use **Server Components** by default (Next.js 15)
- Use **Server Actions** for mutations where appropriate

### Next.js 15 Best Practices

- **Server Components Data Fetching**: In Server Components, use direct library functions (e.g., `getPostById()` from `lib/content.ts`) instead of HTTP fetch to API routes
  - ✅ Good: `const post = await getPostById(id);`
  - ❌ Bad: `const response = await fetch(\`/api/posts/\${id}\`);`
  - Rationale: Direct function calls are faster, more reliable, and don't require base URL configuration
- **Client Components**: Use API routes via fetch for client-side data fetching and mutations
- **API Routes**: Still needed for client-side requests and external API access
- **Suspense Boundaries**: Client Components that use `useSearchParams()`, `usePathname()`, or `useRouter()` must be wrapped in a Suspense boundary when rendered from Server Components
  - ✅ Good: `<Suspense fallback={<div>Loading...</div>}><ClientComponent /></Suspense>`
  - ❌ Bad: `<ClientComponent />` (directly in Server Component)
  - Error: "useSearchParams() should be wrapped in a suspense boundary"
  - Rationale: Prevents build errors and enables proper streaming/loading states

### File Naming

- Components: PascalCase (`PostEditor.tsx`)
- API Routes: kebab-case (`/api/posts/publish/route.ts`)
- Utilities: camelCase (`formatDate.ts`)
- Content files: kebab-case (`my-first-post.json`)

### API Conventions

- RESTful endpoints under `/api/`
- Return JSON responses with consistent error format
- Use HTTP status codes correctly (200, 201, 400, 401, 404, 500)

### Content Schema (Post)

```typescript
{
  id: string;           // Unique identifier (slug or UUID)
  title: string;
  slug: string;         // URL-friendly title
  content: string;      // HTML from TipTap editor
  excerpt?: string;     // Optional summary
  author: string;
  status: 'draft' | 'published';
  publishedAt?: string; // ISO 8601 timestamp
  updatedAt: string;
  createdAt: string;
  featuredImage?: string; // Path to media file
  tags?: string[];
  metadata?: Record<string, any>; // Custom fields
}
```

## Dependencies & Infrastructure

### Core Dependencies

- `next` - Framework
- `react`, `react-dom` - UI library
- `typescript`, `@types/*` - Type safety
- `tailwindcss` - Styling
- `zod` - Validation
- `react-hook-form` - Form state management
- `@hookform/resolvers` - Zod integration for forms
- `sonner` - Toast notifications
- `lucide-react` - Icon library (✅ implemented)
- `shadcn/ui` - UI components
- `next-auth` - Authentication (✅ implemented)
- `@tiptap/react` - Rich text editor (✅ implemented)
- `@tiptap/starter-kit` - TipTap core extensions
- `@tiptap/extension-*` - Additional TipTap extensions
- `react-dropzone` - Drag & drop file upload (✅ implemented)
- `sharp` - Image processing and optimization (✅ implemented)

### Development Dependencies

- `eslint`, `prettier` - Code quality
- `@types/node` - Node.js types

### Infrastructure

- **VPS with Coolify** - Production environment
- **Docker** - Container runtime
- **Volume mounts** - Persistent storage for `/content` directory
- **Environment variables** - Config (webhook URLs, auth secrets)

### Environment Variables (Required)

```env
# Auth
NEXTAUTH_SECRET=xxx
NEXTAUTH_URL=https://cms.customer-domain.com
ADMIN_USERNAME=admin
ADMIN_PASSWORD=your-secure-password

# Webhook
WEBHOOK_URL=https://build-service.com/webhook
WEBHOOK_SECRET=xxx

# Content API
CONTENT_API_KEY=your-secret-api-key-here

# Optional
NODE_ENV=production
```

## Implementation Status

### Completed Features

✅ **API Routes** (Feature #01)

- Full REST API for post management
- Zod validation for all endpoints
- Consistent error handling and response format
- Files: `api/posts/route.ts`, `api/posts/[id]/route.ts`, `api/posts/[id]/publish/route.ts`
- Libraries: `lib/validation.ts`, `lib/api-response.ts`

✅ **Post Forms** (Feature #02)

- PostForm component with React Hook Form + Zod validation
- Auto-save functionality (every 30s in edit mode)
- Client-side slug generation from title
- Unsaved changes warning
- Toast notifications (sonner)
- Create Post page (`/posts/new/page.tsx`)
- Edit Post page (`/posts/[id]/edit/page.tsx`)
- Full CRUD operations (Create, Update, Delete, Publish)
- Rich Text Editor integration (TipTap)
- Files: `components/PostForm.tsx`, `app/posts/new/page.tsx`, `app/posts/[id]/edit/page.tsx`
- Dependencies: `react-hook-form`, `@hookform/resolvers`, `sonner`, `@tiptap/react`
- shadcn/ui components: form, input, textarea, button, label, select, sonner

✅ **Rich Text Editor** (Feature #03)

- Notion-like editor using TipTap
- Toolbar with all formatting options (bold, italic, headings, lists, links, images, etc.)
- Word count, character count, reading time statistics
- HTML output format (for easy consumption by external sites)
- SSR-compatible with Next.js 15
- Markdown shortcuts (e.g., `**` for bold)
- Custom CSS styling for all formatting options
- Files: `components/editor/Editor.tsx`, `components/editor/EditorToolbar.tsx`, `components/editor/extensions.ts`
- Libraries: `lib/editor-utils.ts`
- Dependencies: `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-*`

✅ **Post List** (Feature #04)

- Post overview page with Grid and Table view toggle
- Filter by status (all, draft, published)
- Filter by tags (dropdown with all available tags)
- Search functionality (debounced 300ms, searches in title and excerpt)
- Sorting (date ascending/descending, title A-Z/Z-A)
- Quick actions (Edit, Delete, Publish)
- URL state management for all filters
- Empty state with "Create your first post" button
- Post count display
- Files: `app/posts/page.tsx`, `components/PostsClient.tsx`, `components/PostList.tsx`, `components/PostCard.tsx`, `components/PostFilters.tsx`
- Libraries: `lib/post-filters.ts`
- shadcn/ui components: table, card, badge
- Dependencies: `lucide-react` (icons)

✅ **Media Upload** (Feature #05)

- Drag & drop file upload with react-dropzone
- File type and size validation (10MB limit)
- Secure filename sanitization (XSS and directory traversal prevention)
- Support for JPG, PNG, WebP, GIF, SVG, PDF
- **Automatic image optimization:**
  - Auto-resize images wider than 1500px (maintains aspect ratio)
  - Convert JPG/PNG to WebP format (85% quality)
  - Reduces file size significantly
  - GIF, SVG, and PDF files saved unchanged
- API endpoint for upload: `POST /api/media/upload`
- API endpoint for serving files: `GET /api/media/serve/[...path]`
- Integration into TipTap Editor (image upload dialog)
- **Featured Image Upload** in PostForm (with preview and delete)
- Auto-upload on file drop
- Toast notifications for upload status
- Files: `api/media/upload/route.ts`, `api/media/serve/[...path]/route.ts`, `components/MediaUpload.tsx`, `components/MediaDropzone.tsx`, `components/PostForm.tsx`
- Libraries: `lib/upload.ts`
- shadcn/ui components: dialog
- Dependencies: `react-dropzone`, `sharp`

✅ **Webhook System** (Feature #07)

- Webhook triggering on post publish, unpublish, and delete events
- HMAC SHA256 signature generation for security
- Non-blocking webhook calls (errors logged, not blocking responses)
- Environment variable configuration (`WEBHOOK_URL`, `WEBHOOK_SECRET`)
- Three webhook events:
  - `post.published` - Triggered when a post is published
  - `post.unpublished` - Triggered when a published post is set back to draft
  - `post.deleted` - Triggered when a post is deleted
- Files: `lib/webhook.ts`, `api/posts/[id]/publish/route.ts`, `api/posts/[id]/route.ts`
- Uses Node.js built-in `crypto` module for HMAC signatures

✅ **Content API** (Feature #08)

- Public read-only API for fetching published posts
- API Key authentication (Bearer token)
- Two endpoints:
  - `GET /api/content` - List all published posts with pagination
  - `GET /api/content/[slug]` - Get single post by slug
- Pagination support (limit, offset)
- CORS headers for external access
- Caching headers (Cache-Control, ETag)
- HTTP 304 Not Modified support
- Only published posts accessible
- Sorted by publishedAt (newest first)
- Environment variable: `CONTENT_API_KEY`
- Files: `api/content/route.ts`, `api/content/[slug]/route.ts`
- Libraries: `lib/auth-api.ts`, `lib/content.ts` (extended with `getPublishedPosts`, `getPostBySlug`)
- Middleware: `src/middleware.ts` (security headers)

✅ **Authentication** (Feature #09)

- Session-based authentication with next-auth v5 (Auth.js)
- Credentials provider (username + password)
- Single-user setup via environment variables
- Login page with form validation
- Route protection via middleware
- Header component with user info and logout button
- Session management (7-day expiry)
- Protected routes: All pages except /login and /api/content/\*
- Files: `lib/auth.ts`, `app/api/auth/[...nextauth]/route.ts`, `app/login/page.tsx`, `components/LoginForm.tsx`, `components/LogoutButton.tsx`, `components/Header.tsx`, `components/SessionProvider.tsx`
- Middleware: Updated `src/middleware.ts` (authentication + security headers)
- Dependencies: `next-auth@beta`
- Environment variables: `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`

✅ **Authorization** (Feature #10)

- API route protection for all private endpoints
- Auth-helper library with `requireAuth()` and error responses
- Protected API endpoints:
  - `GET/POST /api/posts` - List and create posts
  - `GET/PATCH/DELETE /api/posts/[id]` - Single post operations
  - `POST /api/posts/[id]/publish` - Publish posts
  - `POST /api/media/upload` - Upload media files
- Enhanced middleware with login page redirect for authenticated users
- 401 Unauthorized responses for unauthenticated API requests
- Files: `lib/auth-helpers.ts`
- Updated: All API routes, `src/middleware.ts`

✅ **Media Library** (Feature #06)

- Full media management interface with grid layout
- **Browse & Preview:**
  - Grid view with thumbnails for images
  - Click to preview images in full-screen lightbox
  - File information (name, size, upload date)
- **Search & Filter:**
  - Search by filename
  - Filter by type (All, Images Only, Documents Only)
  - Sort by date (newest/oldest), name (A-Z/Z-A), size (largest/smallest)
- **File Actions:**
  - Delete with confirmation dialog
  - Rename files (keeps timestamp prefix)
  - Copy URL to clipboard
  - Download files
- **Editor Integration:**
  - "Insert from Library" button in TipTap toolbar
  - MediaSelector modal for quick image selection
  - Upload new files directly from selector
- **API Endpoints:**
  - `GET /api/media` - List all media files with metadata
  - `GET /api/media/[filename]` - Get single file metadata
  - `DELETE /api/media/[filename]` - Delete file
  - `PATCH /api/media/[filename]` - Rename file
- **Navigation:**
  - Media link in header navigation
  - Stats dashboard (total files, images, documents)
- Files: `app/media/page.tsx`, `api/media/route.ts`, `api/media/[filename]/route.ts`, `components/MediaLibrary.tsx`, `components/MediaGrid.tsx`, `components/MediaSelector.tsx`, `components/editor/EditorToolbar.tsx` (updated)
- Libraries: `lib/media.ts` (file scanning, metadata, rename, delete, formatting)
- shadcn/ui components: dialog, input, select
- Dependencies: `lucide-react` (icons)

### Pending Features

## Project Structure

```
/flaty_cms
  /src
    /app
      /api
        /auth
          /[...nextauth]
            /route.ts     # ✅ NextAuth API handler
        /posts
          /route.ts           # ✅ GET all posts, POST create
          /[id]
            /route.ts         # ✅ GET, PATCH, DELETE single post (with webhooks)
            /publish
              /route.ts       # ✅ POST to publish (with webhook trigger)
        /content
          /route.ts         # ✅ GET published posts (with pagination)
          /[slug]
            /route.ts       # ✅ GET single post by slug
        /media
          /route.ts           # ✅ GET all media, List with metadata
          /upload
            /route.ts         # ✅ POST upload media files
          /serve
            /[...path]
              /route.ts       # ✅ GET serve uploaded files
          /[filename]
            /route.ts         # ✅ GET, DELETE, PATCH (rename) single file
      /login
        /page.tsx             # ✅ Login page
      /media
        /page.tsx             # ✅ Media library page
      /posts
        /page.tsx             # Redirect to / (for backward compatibility)
        /new/page.tsx         # ✅ Create post page
        /[id]/edit/page.tsx   # ✅ Edit post page
      /layout.tsx             # ✅ Root layout with SessionProvider, Header, Toaster
      /page.tsx               # ✅ Post list (home page)
    /components
      /ui                     # ✅ shadcn components (form, input, textarea, button, table, card, badge, dialog, etc.)
      /editor                 # ✅ TipTap editor components
        /Editor.tsx           # ✅ Main editor component
        /EditorToolbar.tsx    # ✅ Formatting toolbar with image upload & library
        /extensions.ts        # ✅ TipTap extensions config
      /Header.tsx             # ✅ Header with navigation (Posts, Media)
      /LoginForm.tsx          # ✅ Login form component
      /LogoutButton.tsx       # ✅ Logout button component
      /SessionProvider.tsx    # ✅ NextAuth session provider wrapper
      /PostList.tsx           # ✅ Post list component (table & grid view)
      /PostCard.tsx           # ✅ Post card for grid view
      /PostFilters.tsx        # ✅ Filter & search controls
      /PostsClient.tsx        # ✅ Client wrapper for posts page
      /PostForm.tsx           # ✅ Reusable form component
      /MediaUpload.tsx        # ✅ Media upload wrapper component
      /MediaDropzone.tsx      # ✅ Drag & drop zone component
      /MediaLibrary.tsx       # ✅ Media library main component
      /MediaGrid.tsx          # ✅ Media grid with actions (preview, delete, rename)
      /MediaSelector.tsx      # ✅ Media selector modal for editor
    /lib
      /auth.ts                # ✅ NextAuth configuration (next-auth v5)
      /auth-api.ts            # ✅ API Key authentication (timing-safe comparison)
      /auth-helpers.ts        # ✅ API route auth protection (requireAuth, error responses)
      /content.ts             # ✅ File system operations
      /utils.ts               # ✅ Utility functions (cn, slugify)
      /validation.ts          # ✅ Zod schemas
      /api-response.ts        # ✅ API response helpers
      /editor-utils.ts        # ✅ Editor helper functions (reading time, stats)
      /post-filters.ts        # ✅ Post filtering & sorting logic
      /upload.ts              # ✅ File upload utilities and validation
      /media.ts               # ✅ Media file operations (scan, delete, rename, formatting)
      /webhook.ts             # ✅ Webhook sender (HMAC signatures, events)
    /types
      /post.ts                # ✅ Post type definitions
    /middleware.ts            # ✅ Authentication + authorization + security headers
  /content                    # ✅ Flat file storage (mounted volume)
    /posts
    /media
  /public
  .env.example                # ✅ Example environment variables
  .env.local                  # Local environment (git-ignored)
  docker-compose.yml          # Planned
  Dockerfile                  # Planned
  package.json
  tsconfig.json
  tailwind.config.ts
```
