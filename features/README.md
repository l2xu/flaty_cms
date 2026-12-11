# Features Overview

> **Hinweis:** Diese Dokumente stammen aus der ersten Version (Next.js + Docker). Seit Version 2 läuft Flaty CMS als PHP-Backend mit statischer React-Oberfläche auf Shared Hosting – siehe `README.md`. Die Feature-Beschreibungen gelten inhaltlich weiter, technische Details (API-Routen, Docker) nicht mehr.

Dieser Ordner enthält die Dokumentation aller Features, die noch implementiert werden müssen.

## Status-Legende

- ✅ **Completed** - Feature ist fertig implementiert
- 🚧 **In Progress** - Feature wird gerade entwickelt
- ⏳ **Pending** - Feature wartet auf Implementierung
- 🔄 **Review** - Feature ist implementiert, wird aber noch getestet

## Feature-Liste

### Phase 1: Core CMS Funktionalität

1. ⏳ [API Routes](./01-api-routes.md) - REST API für Post-Management
2. ⏳ [Post Formulare](./02-post-forms.md) - UI für Erstellen/Bearbeiten von Posts
3. ⏳ [Rich Text Editor](./03-rich-text-editor.md) - TipTap Integration
4. ⏳ [Post Liste](./04-post-list.md) - Übersicht aller Posts mit Filter/Suche

### Phase 2: Media & Assets

5. ⏳ [Media Upload](./05-media-upload.md) - Datei-Upload für Bilder/PDFs
6. ⏳ [Media Library](./06-media-library.md) - Verwaltung hochgeladener Dateien

### Phase 3: Webhook & Integration

7. ⏳ [Webhook System](./07-webhook-system.md) - Trigger für externe Builds
8. ⏳ [Content API](./08-content-api.md) - Öffentliche API zum Abrufen von Posts

### Phase 4: Authentication & Security

9. ⏳ [Authentication](./09-authentication.md) - next-auth Integration
10. ⏳ [Authorization](./10-authorization.md) - Route Protection & Permissions

### Phase 5: DevOps & Deployment

11. ⏳ [Docker Setup](./11-docker-setup.md) - Containerisierung
12. ⏳ [Environment Config](./12-environment-config.md) - .env Verwaltung
13. ⏳ [CI/CD](./13-ci-cd.md) - GitHub Actions für Tests/Build

### Phase 6: Polish & Optimization

14. ⏳ [Validation & Error Handling](./14-validation.md) - Zod Schemas & Error Messages
15. ⏳ [UI/UX Improvements](./15-ui-improvements.md) - Responsive Design, Loading States
16. ⏳ [Testing](./16-testing.md) - Unit & Integration Tests

## Priorität

**P0 (Critical Path):**

- API Routes
- Post Formulare
- Rich Text Editor
- Post Liste

**P1 (Important):**

- Media Upload
- Webhook System
- Authentication
- Content API

**P2 (Nice to have):**

- Media Library
- Docker Setup
- CI/CD
- Testing
