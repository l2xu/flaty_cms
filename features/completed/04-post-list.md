# Post Liste & Übersicht

**Status:** ✅ Completed  
**Priority:** P0  
**Completed:** 14. Februar 2026

## Beschreibung

Übersichtsseite aller Blog-Posts mit Filter-, Such- und Sortierfunktionen.

## Implementiert

### ✅ Liste anzeigen

- Alle Posts in Tabellenform oder Card-Layout
- Thumbnail (Featured Image) in Grid View
- Titel, Autor, Datum
- Status Badge (Draft/Published)
- Quick Actions (Edit, Delete, Publish)
- Toggle zwischen Grid & Table View

### ✅ Filter

- **Status:** All, Published, Draft
- **Tags:** Filter by Tag (dropdown mit allen verfügbaren Tags)
- **Author:** ❌ Nicht implementiert (erst bei Multi-User)
- **Date Range:** ❌ Nicht implementiert (nur Sortierung nach Datum)

### ✅ Suche

- Volltextsuche in Titel und Excerpt
- Debounced Input (300ms)
- Clear Filters Button

### ✅ Sortierung

- Nach Datum (newest/oldest)
- Nach Titel (A-Z/Z-A)

### ℹ️ Pagination

- Aktuell: Alle Posts werden angezeigt
- Optional: Server-Side Pagination kann später hinzugefügt werden

## UI Components

### Layout Options

- **Table View** (Standard)
- **Grid View** (Cards mit Thumbnails)

### Actions

- Bulk Actions (später)
  - Bulk Delete
  - Bulk Publish/Unpublish

## Technische Details

### Server Component

```tsx
export default async function PostsPage({ searchParams }) {
	const posts = await getAllPosts();
	const filtered = filterPosts(posts, searchParams);
	// ...
}
```

### URL State

```
/?status=draft&search=hello&sort=date-desc
```

**Note:** Die Post-Liste ist jetzt auf der Root-Seite (`/`) statt `/posts`.
URL-Parameter funktionieren direkt auf `/`.

## Dateien erstellt

- ✅ `src/app/page.tsx` (Root Page - Post List)
- ✅ `src/app/posts/page.tsx` (Redirect zu `/` für Backward Compatibility)
- ✅ `src/components/PostsClient.tsx` (Client Wrapper)
- ✅ `src/components/PostList.tsx` (Table & Grid Rendering)
- ✅ `src/components/PostCard.tsx` (Card Component für Grid View)
- ✅ `src/components/PostFilters.tsx` (Filter Controls)
- ✅ `src/lib/post-filters.ts` (Filter & Sort Logik)

## Dependencies hinzugefügt

- ✅ shadcn/ui Components:
  - Table
  - Card
  - Badge
  - Input (bereits vorhanden)
  - Select (bereits vorhanden)
- ✅ lucide-react (für Icons)

## Nice-to-have

- Export als CSV
- Quick Preview (Modal)
- Drag & Drop Reordering
- Column Customization
