# Media Library

**Status:** ✅ Completed  
**Priority:** P2  
**Estimated Time:** 2-3 hours

## Beschreibung

Verwaltungsoberfläche für alle hochgeladenen Media-Dateien mit Suche, Filter und Re-use.

## Features

### Übersicht

- Grid-Layout mit Thumbnails
- Datei-Informationen (Name, Größe, Datum)
- Preview on Hover/Click

### Actions

- Delete File (mit Warning)
- Copy URL to Clipboard
- Download File
- Rename (optional)

### Search & Filter

- Suche nach Dateinamen
- Filter nach Typ (Images, PDFs, etc.)
- Sortierung nach Datum/Name/Größe

### Integration

- Auswahl-Modal im Editor
- "Insert from Library" Button

## UI/UX

### Grid View

```
[IMG] [IMG] [IMG]
[IMG] [IMG] [PDF]
```

### List View (optional)

```
📷 image.jpg    | 2.3 MB | 2024-02-14
📄 document.pdf | 1.1 MB | 2024-02-13
```

## Technische Details

### API Endpoint

**GET** `/api/media` - Liste aller Dateien

### File System Scan

```ts
async function getMediaFiles() {
	const files = await fs.readdir(MEDIA_DIR);
	return files.map(async (file) => ({
		name: file,
		size: await getFileSize(file),
		type: getFileType(file),
		url: `/content/media/uploads/${file}`,
	}));
}
```

## Dateien zu erstellen

- `src/app/api/media/route.ts`
- `src/app/media/page.tsx`
- `src/components/MediaLibrary.tsx`
- `src/components/MediaGrid.tsx`
- `src/components/MediaSelector.tsx` (Modal)

## Dependencies

- Bestehende shadcn/ui Components
- Optional: @radix-ui/react-dialog (für Modal)

## Nice-to-have

- Folders/Collections
- Bulk Delete
- Usage Tracking (welche Datei wo verwendet)
- CDN Integration
