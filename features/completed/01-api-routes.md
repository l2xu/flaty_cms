# API Routes

**Status:** ✅ Done  
**Priority:** P0  
**Completed:** 14. Februar 2026

## Beschreibung

REST API Endpoints für das Post-Management erstellen. Diese ermöglichen CRUD-Operationen über HTTP.

## Endpoints

### Posts Collection (`/api/posts`)

- **GET** `/api/posts` - Alle Posts abrufen (mit Status-Filter)
- **POST** `/api/posts` - Neuen Post erstellen

### Single Post (`/api/posts/[id]`)

- **GET** `/api/posts/[id]` - Einzelnen Post abrufen
- **PATCH** `/api/posts/[id]` - Post aktualisieren
- **DELETE** `/api/posts/[id]` - Post löschen

### Publish Action (`/api/posts/[id]/publish`)

- **POST** `/api/posts/[id]/publish` - Post veröffentlichen & Webhook triggern

## Technische Details

### Validierung

- Zod Schemas für Request-Validierung
- Error Handling mit sinnvollen HTTP Status Codes

### Response Format

```json
{
  "success": true,
  "data": { ... },
  "error": null
}
```

### Error Format

```json
{
  "success": false,
  "data": null,
  "error": {
    "message": "Validation failed",
    "details": [...]
  }
}
```

## Dateien zu erstellen

- `src/app/api/posts/route.ts`
- `src/app/api/posts/[id]/route.ts`
- `src/app/api/posts/[id]/publish/route.ts`
- `src/lib/validation.ts` (Zod Schemas)
- `src/lib/api-response.ts` (Helper für Responses)

## Dependencies

- Zod (bereits installiert)
- Bestehende `lib/content.ts` Funktionen

## Tests

- POST mit gültigen Daten
- POST mit ungültigen Daten (Validation Error)
- GET existierender Post
- GET nicht-existierender Post (404)
- PATCH/DELETE Operationen
