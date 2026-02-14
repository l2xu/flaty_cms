# Media Upload

**Status:** ✅ Completed  
**Priority:** P1  
**Estimated Time:** 3-4 hours  
**Actual Time:** ~2 hours

## Beschreibung

Datei-Upload System für Bilder, PDFs und andere Media-Dateien mit Validierung und Optimierung.

## Features

### Upload Methods

- ✅ Drag & Drop Zone
- ✅ Click to Browse
- ⏳ Paste from Clipboard (not implemented yet)

### Supported Formats

- **Images:** JPG, PNG, WebP, GIF, SVG
- **Documents:** PDF
- **Size Limit:** 10MB (hardcoded)

### Image Processing

- ✅ Auto-Resize für große Bilder (max 1500px breit)
- ✅ WebP Conversion (85% quality)
- ⏳ Thumbnail Generation (not implemented - can be added later)
- ✅ EXIF-Daten entfernen (automatically removed by sharp)

## API Endpoint

### POST `/api/media/upload`

**Request:**

```
Content-Type: multipart/form-data
```

**Response:**

```json
{
	"success": true,
	"data": {
		"filename": "1707912345-image.jpg",
		"url": "/api/media/serve/1707912345-image.jpg",
		"size": 123456,
		"type": "image/jpeg"
	}
}
```

## Technische Details

### File Naming

```
{timestamp}-{sanitized-filename}.{ext}
```

### Storage Strategy

- Lokal: `/content/media/uploads/`
- Docker Volume Mount
- Später: S3-kompatibles Storage

### Validierung

- File Type Check (MIME Type)
- File Size Limit
- Filename Sanitization (XSS Prevention)

## Dateien erstellt

- ✅ `src/app/api/media/upload/route.ts` - Upload endpoint
- ✅ `src/app/api/media/serve/[...path]/route.ts` - File serving endpoint
- ✅ `src/components/MediaUpload.tsx` - Main upload component
- ✅ `src/components/MediaDropzone.tsx` - Drag & drop zone
- ✅ `src/lib/upload.ts` - Upload utilities and validation
- ⏳ `src/lib/image-processing.ts` (not implemented - basic upload only)

## Dependencies

**Installiert:**

```bash
npm install react-dropzone  # ✅ Installed
npm install sharp            # ✅ Installed (for image processing)
```

## Integration in Editor

```tsx
<MediaUpload
	onUploadComplete={(url) => {
		editor.chain().focus().setImage({ src: url }).run();
	}}
/>
```

## Security Considerations

- MIME Type Validation
- File Size Limits
- Sanitize Filenames
- Prevent Directory Traversal
- Rate Limiting (später)

## Nice-to-have

- Progress Bar beim Upload
- Multiple Files gleichzeitig
- Crop/Resize UI
- Alt-Text für Accessibility

## Implementation Notes

### What was implemented:

1. **Upload System with Image Processing**
   - Drag & drop file upload with react-dropzone
   - File type and size validation (10MB limit, hardcoded)
   - Secure filename sanitization to prevent XSS and directory traversal
   - Multipart form data handling
   - **Automatic image optimization:**
     - Resize images wider than 1500px (maintains aspect ratio)
     - Convert JPG/PNG to WebP format (85% quality)
     - Reduces file size significantly
     - GIF, SVG, and PDF files are saved unchanged

2. **API Endpoints**
   - `POST /api/media/upload` - Upload files with validation
   - `GET /api/media/serve/[...path]` - Serve uploaded files with proper content types and caching

3. **UI Components**
   - `MediaDropzone` - Reusable drag & drop component with preview
   - `MediaUpload` - Wrapper with auto-upload and callback support
   - Integration into TipTap Editor via Dialog

4. **Security**
   - MIME type validation (images + PDF only)
   - File size limits (10MB)
   - Filename sanitization (removes special characters, prevents path traversal)
   - Content-Type headers for served files
   - Path validation in serve endpoint

5. **Editor Integration**
   - Added shadcn/ui Dialog component
   - Image button in toolbar opens upload dialog
   - Auto-upload on file drop
   - Uploaded images automatically inserted into editor
   - Dialog closes on successful upload
   - **Featured Image Upload** in PostForm
     - Upload button to add featured image
     - Image preview with delete option
     - Same optimization as editor images (WebP, resize, etc.)

### What was NOT implemented (optional features):

- Thumbnail generation
- Paste from clipboard
- Progress bar
- Multiple file uploads at once
- Crop/resize UI
- Alt-text input
- Animated GIF support (GIFs are saved as-is, not processed)

### File Storage:

- Files stored in `/content/media/uploads/`
- Filename format: `{timestamp}-{sanitized-filename}.{ext}`
- Files served via API route (not static files)
- Supports: JPG, PNG, WebP, GIF, SVG, PDF
