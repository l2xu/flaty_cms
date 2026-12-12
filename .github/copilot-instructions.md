# Projekt-Hinweise für KI-Assistenten

**Flaty CMS** ist ein Flat-File-CMS mit frei konfigurierbaren Inhaltstypen (Beiträge, Team, Termine, Öffnungszeiten …), das auf normalem Shared Hosting (PHP 8, Apache/.htaccess, z. B. Plesk) läuft. Siehe `README.md` für Installation und API.

## Architektur

- **Oberfläche** (`src/`): React 19 + Vite + Tailwind 4 + shadcn/ui + TipTap. Reine Client-App, gebaut zu statischen Dateien.
  - `HashRouter` (react-router 7) und `base: "./"`: läuft in jedem Unterordner ohne Server-Rewrites.
  - Alle Server-Aufrufe laufen über `src/lib/api.ts` → `api.php?action=…`. Nur GET/POST, weil manche Hoster PUT/PATCH/DELETE blockieren.
  - Schreibende Aufrufe senden automatisch den CSRF-Token (`X-CSRF-Token`).
  - Sitzung/Benutzer über `useAuth()` aus `src/lib/auth.tsx`. Dort auch `branding`, `types` (Inhaltstypen aus `config.php`) und `warnings` (Hinweise zu fehlerhafter Config).
  - Inhaltstypen: TS-Typen und Helfer in `src/lib/content-types.ts`, Hooks `useContentTypes()` / `useContentType(key)` in `src/lib/use-content-types.ts`. Routen `#/<typ>` (Liste bzw. Formular eines einzelnen Inhalts), `#/<typ>/new`, `#/<typ>/<id>`; Pfade mit `typePath()` / `entryPath()` bauen.
  - Ein Formular für alle Typen: `components/EntryForm.tsx`. Eigene Felder rendert `components/fields/` (`FieldInput` je Feldtyp, `CustomFields` im Formularraster); geprüft wird mit `buildEntrySchema(type)` aus `lib/validation.ts`, passend zu `clean_field_value()` im Backend.
  - Bezeichnungen nie fest schreiben, sondern `type.label` / `type.singular` / `type.plural` / `type.newLabel` verwenden und Sätze so formulieren, dass sie für jedes Genus passen („Person gelöscht“, nicht „Diesen Beitrag löschen?“).
- **Backend** (`server/`): reines PHP ohne Framework und ohne Composer.
  - `api.php` ist der einzige Einstiegspunkt (Router per `action`).
  - `core/*.php`: `bootstrap` (Config, Fehler, Hilfsfunktionen), `branding` (White-Labeling, Felder), `types` (Inhaltstypen und Felder aus der Config prüfen, `content_types()`, `config_warning()`), `auth`, `entries` (Einträge aller Typen speichern, prüfen, sortieren; einzelne Inhalte), `media`, `deploy` (Webhook, automatisches Website-Update, Rückmeldung vom Build), `content` (öffentliche Content-API), `history` (Versionen, Papierkorb, Tag-Liste).
  - Aktionen für Einträge (`posts`, `post-save`, `post-publish` …) nehmen `?type=<typ>` (Standard `posts`) und holen den Typ mit `request_type()`. Einzelne Inhalte über `single` / `single-save`.
  - Konfiguration in `config.php` (Vorlage `config.sample.php`), Daten in `data/`, Medien in `uploads/`.
  - Antworten immer `{ success, data, error: { message, details } }`. Fehler als `throw new HttpError('Text', status)`.
- **Build**: `npm run build` → `dist/` = fertiger Upload-Ordner (Vite-Build + Kopie von `server/` ohne config/Inhalte).

## Konventionen

- PHP-Code muss auf PHP 8.0 laufen und darf nur Standard-Erweiterungen voraussetzen. GD, cURL, mbstring, exif und iconv sind optional und brauchen einen Fallback.
- Jede PHP-Datei in `core/` beginnt mit `defined('FLATY') || exit;`.
- Dateien atomar schreiben (`write_json_file`). Dateinamen und IDs vom Client immer validieren (`entry_file`, `valid_entry_id`, `media_path`).
- Medien werden in Einträgen relativ als `uploads/<datei>` gespeichert, auch in eigenen Feldern (`{src, alt}` bei Bildern). Erst die Content-API macht daraus absolute URLs. Umbenennen und Löschen von Medien durchsucht alle Einträge (`replace_file_references`, `remove_file_references`).
- Eigene Felder stehen im Eintrag unter `fields`. Werte von Feldern, die nicht (mehr) in der Config stehen, beim Speichern behalten (`merge_custom_fields`), aber nicht ausliefern (`public_field_values`).
- Ungültige Config nie mit Fehler abbrechen: überspringen und `config_warning()` aufrufen, damit der Hinweis in der Oberfläche erscheint.
- Texte in der Oberfläche auf Deutsch.
- Das CMS baut die Website nicht selbst. Es löst nur den Webhook aus und nimmt optional eine Rückmeldung an (`deploy-callback`).
- Website-Status im Frontend über `useDeploy()` aus `src/lib/deploy.tsx`. Aktionen, die veröffentlichte Inhalte ändern, geben `{ deploy }` zurück; Ergebnis mit `announce()` melden.
- `mark_content_changed()` (Hinweis „Änderungen noch nicht auf der Website“) nur aufrufen, wenn sich veröffentlichte Inhalte ändern. Entwürfe und neue Uploads betreffen die Website nicht.
- Einträge werden nie direkt gelöscht, sondern mit `trash_entry()` in den Papierkorb gelegt. Endgültig löschen nur über den Papierkorb (`delete_from_trash`, entfernt auch die Versionen).
- `update_entry()` / `save_single()` bekommen den Benutzer mit, damit `remember_version()` Versionen anlegen kann. Neue eingebaute Felder auch in `VERSION_FIELDS` (`core/history.php`) und `RESTORABLE_FIELDS` (`EntryForm.tsx`) eintragen; ein neuer Feldtyp braucht `FIELD_TYPES` (`types.php`), `clean_field_value()` (`entries.php`), `FieldInput`, `fieldError()` und `formatFieldValue()`.
- Werte, die das Formular selbst setzt (Slug, Status), mit `setQuietly()` setzen. React Hook Form meldet `setValue` auf beobachteten Feldern sonst mit dem Ereignistyp der letzten Eingabe, und das Formular hielte sie für ungespeicherte Änderungen.
- Bubble-Menüs im Editor (`EditorBubbleMenus.tsx`): `shouldShow` und `options` außerhalb der Komponente definieren. Sonst überschreiben sich mehrere Menüs gegenseitig die Einstellungen (TipTap nutzt für alle denselben Meta-Key).
- Dialoge, die per Portal gerendert werden und ein eigenes `<form>` haben, rufen beim Absenden `e.stopPropagation()` auf. Sonst löst das Absenden auch das Formular des Eintrags aus.
- Die Oberfläche muss auf dem Handy bedienbar bleiben: ab `md:` Desktop-Layout, darunter Kopfzeile mit Menü (`MobileHeader`) und Aktionen in der Leiste unten.
