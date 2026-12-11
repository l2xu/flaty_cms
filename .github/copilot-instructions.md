# Projekt-Hinweise für KI-Assistenten

**Flaty CMS** ist ein Flat-File-CMS für Blogbeiträge, das auf normalem Shared Hosting (PHP 8, Apache/.htaccess, z. B. Plesk) läuft. Siehe `README.md` für Installation und API.

## Architektur

- **Oberfläche** (`src/`): React 19 + Vite + Tailwind 4 + shadcn/ui + TipTap. Reine Client-App, gebaut zu statischen Dateien.
  - `HashRouter` (react-router 7) und `base: "./"`: läuft in jedem Unterordner ohne Server-Rewrites.
  - Alle Server-Aufrufe laufen über `src/lib/api.ts` → `api.php?action=…`. Nur GET/POST, weil manche Hoster PUT/PATCH/DELETE blockieren.
  - Schreibende Aufrufe senden automatisch den CSRF-Token (`X-CSRF-Token`).
  - Sitzung/Benutzer über `useAuth()` aus `src/lib/auth.tsx`. Dort auch `branding`, `labels` und `fields` (White-Labeling aus `config.php`).
  - Bezeichnungen für Beiträge nie fest schreiben, sondern `labels.post` / `labels.posts` / `labels.newPost` verwenden und Sätze so formulieren, dass sie für jedes Genus passen („Meldung gelöscht“, nicht „Diesen Beitrag löschen?“).
- **Backend** (`server/`): reines PHP ohne Framework und ohne Composer.
  - `api.php` ist der einzige Einstiegspunkt (Router per `action`).
  - `core/*.php`: `bootstrap` (Config, Fehler, Hilfsfunktionen), `branding` (White-Labeling, Felder), `auth`, `posts`, `media`, `deploy` (Webhook, automatisches Website-Update, Rückmeldung vom Build), `content` (öffentliche Content-API), `history` (Versionen, Papierkorb, Tag-Liste).
  - Konfiguration in `config.php` (Vorlage `config.sample.php`), Daten in `data/`, Medien in `uploads/`.
  - Antworten immer `{ success, data, error: { message, details } }`. Fehler als `throw new HttpError('Text', status)`.
- **Build**: `npm run build` → `dist/` = fertiger Upload-Ordner (Vite-Build + Kopie von `server/` ohne config/Inhalte).

## Konventionen

- PHP-Code muss auf PHP 8.0 laufen und darf nur Standard-Erweiterungen voraussetzen. GD, cURL, mbstring, exif und iconv sind optional und brauchen einen Fallback.
- Jede PHP-Datei in `core/` beginnt mit `defined('FLATY') || exit;`.
- Dateien atomar schreiben (`write_json_file`). Dateinamen und IDs vom Client immer validieren (`post_file`, `media_path`).
- Medien werden in Beiträgen relativ als `uploads/<datei>` gespeichert. Erst die Content-API macht daraus absolute URLs.
- Texte in der Oberfläche auf Deutsch.
- Das CMS baut die Website nicht selbst. Es löst nur den Webhook aus und nimmt optional eine Rückmeldung an (`deploy-callback`).
- Website-Status im Frontend über `useDeploy()` aus `src/lib/deploy.tsx`. Aktionen, die veröffentlichte Inhalte ändern, geben `{ deploy }` zurück; Ergebnis mit `announce()` melden.
- `mark_content_changed()` (Hinweis „Änderungen noch nicht auf der Website“) nur aufrufen, wenn sich veröffentlichte Inhalte ändern. Entwürfe und neue Uploads betreffen die Website nicht.
- Beiträge werden nie direkt gelöscht, sondern mit `trash_post()` in den Papierkorb gelegt. Endgültig löschen nur über den Papierkorb (`delete_from_trash`, entfernt auch die Versionen).
- `update_post()` bekommt den Benutzer mit, damit `remember_version()` Versionen anlegen kann. Neue Beitragsfelder auch in `VERSION_FIELDS` (`core/history.php`) und `RESTORABLE_FIELDS` (`PostForm.tsx`) eintragen.
- Bubble-Menüs im Editor (`EditorBubbleMenus.tsx`): `shouldShow` und `options` außerhalb der Komponente definieren. Sonst überschreiben sich mehrere Menüs gegenseitig die Einstellungen (TipTap nutzt für alle denselben Meta-Key).
- Dialoge, die per Portal gerendert werden und ein eigenes `<form>` haben, rufen beim Absenden `e.stopPropagation()` auf. Sonst löst das Absenden auch das Formular des Beitrags aus.
- Die Oberfläche muss auf dem Handy bedienbar bleiben: ab `md:` Desktop-Layout, darunter Kopfzeile mit Menü (`MobileHeader`) und Aktionen in der Leiste unten.
