# Post Formulare

**Status:** ✅ Completed  
**Priority:** P0  
**Completed:** February 14, 2026

## Beschreibung

UI-Formulare für das Erstellen und Bearbeiten von Blog-Posts mit React Hook Form und Zod-Validierung.

## Komponenten

### PostForm Component

- Wiederverwendbar für Create & Edit
- React Hook Form Integration
- Client-side Validierung mit Zod
- Auto-Save als Draft (optional)

### Felder

- **Title** - Text Input (required)
- **Slug** - Text Input (auto-generiert, editierbar)
- **Content** - Rich Text Editor (TipTap/Lexical)
- **Excerpt** - Textarea (optional)
- **Author** - Text Input (default: aktueller User)
- **Status** - Select: Draft/Published
- **Featured Image** - File Upload (optional)
- **Tags** - Multi-Input (optional)

## Pages

### Create Post (`/posts/new/page.tsx`)

- Leeres Formular
- Speichert neuen Post
- Redirect zu Edit nach Erstellung

### Edit Post (`/posts/[id]/edit/page.tsx`)

- Lädt existierenden Post
- Update via PATCH
- Delete-Button mit Bestätigung
- Publish-Button

## Technische Details

### Form State Management

```tsx
const form = useForm<CreatePostInput>({
  resolver: zodResolver(createPostSchema),
  defaultValues: { ... }
});
```

### Actions

- Save as Draft
- Publish
- Delete
- Cancel (zurück zur Liste)

### UI Components (shadcn)

- Form
- Input
- Textarea
- Button
- Select
- Label
- Alert (für Errors)

## Dateien zu erstellen

- `src/components/PostForm.tsx`
- `src/app/posts/new/page.tsx`
- `src/app/posts/[id]/edit/page.tsx`
- `src/lib/validation.ts` (erweitern)

## Dependencies

- react-hook-form
- @hookform/resolvers/zod
- shadcn/ui components

## UX Features

- Unsaved changes warning
- Loading states beim Speichern
- Success/Error Toasts
- Auto-save Draft (alle 30s)

## Implementation Notes

### Implemented Features

✅ **PostForm Component** (`src/components/PostForm.tsx`)

- Reusable form for both create and edit modes
- React Hook Form with Zod validation
- Auto-save functionality (every 30 seconds in edit mode)
- Slug auto-generation from title (client-side)
- Unsaved changes browser warning
- Toast notifications for success/error states
- Loading states for all async operations

✅ **Create Post Page** (`src/app/posts/new/page.tsx`)

- Empty form for new posts
- Redirects to edit page after creation

✅ **Edit Post Page** (`src/app/posts/[id]/edit/page.tsx`)

- Server-side post fetching
- Full CRUD operations (Update, Delete, Publish)
- Auto-save indicator with last saved timestamp

### Dependencies Installed

- `react-hook-form` - Form state management
- `@hookform/resolvers` - Zod integration for validation
- `sonner` - Toast notifications

### shadcn/ui Components Added

- form
- input
- textarea
- button
- label
- select
- sonner (toast replacement)

### Additional Changes

- Added `slugify()` utility function to `src/lib/utils.ts`
- Updated `createPostSchema` in `src/lib/validation.ts` to make `status` required
- Added `<Toaster />` component to root layout
- Fixed API route to handle required status field with default fallback

### Temporary Limitations

- **Content field** uses simple Textarea (Rich Text Editor coming in Feature #03)
- **Featured Image** is a text input field (Media Upload coming in Feature #05)
- **Tags** use comma-separated input (dedicated tag component possible later)
- **Slug** stored in metadata field (will be moved to dedicated field when needed)

### Next Steps

- Implement Rich Text Editor (Feature #03)
- Replace featured image text input with file upload (Feature #05)
- Add post list view (Feature #04)
