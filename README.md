# Flaty CMS

Ein kleines Open-Source-CMS ([MIT-Lizenz](LICENSE)) auf Flat-File-Basis für Websites, das auf **ganz normalem Shared Hosting** läuft (z. B. Plesk, All-Inkl, Strato, IONOS). Es braucht weder Datenbank noch Node.js oder Docker, nur **PHP 8**.

- **Inhaltstypen frei wählbar:** Beiträge, Team, Termine, Referenzen, Öffnungszeiten, Texte der Startseite … Was es gibt und welche Felder sie haben, steht in `config.php`. Die Oberfläche baut daraus die Formulare, siehe [Inhaltstypen](#inhaltstypen).
- Inhalte werden als JSON-Dateien gespeichert, Bilder als Dateien im Ordner `uploads/`.
- Logins stehen in einer einzigen Datei: `config.php`.
- **„Veröffentlichen“** (oder der Button „Website aktualisieren“) ruft einen Webhook auf. Danach ist die Arbeit des CMS beendet. Auf Wunsch meldet der Build zurück, ob die Website fertig ist.
- Die Website holt sich die Inhalte beim Bauen über die **Content-API**.
- Gelöschte Beiträge landen im **Papierkorb**, frühere Stände bleiben als **Versionen** erhalten.
- Funktioniert auch auf dem **Handy**: Menü zum Aufklappen, Speichern-Leiste unten.

```
┌──────────────┐      „Veröffentlichen“     ┌─────────────────────┐
│  Flaty CMS   │ ─────── Webhook ─────────▶ │ Build-System        │
│ (Webhoster,  │                            │ (GitHub Actions,    │
│  Ordner /cms)│ ◀── GET api.php?action= ── │  Coolify, n8n, …)   │
│              │       content              │                     │
│              │ ◀── „fertig“ (optional) ── │                     │
└──────────────┘                            └──────────┬──────────┘
                                                       │ baut & lädt hoch
                                                       ▼
                                                ┌─────────────┐
                                                │  Website    │
                                                └─────────────┘
```

**Warum baut das CMS die Website nicht selbst?** Ein CMS verwaltet Inhalte. Wie die Website daraus gebaut und wohin sie hochgeladen wird, gehört zum Website-Projekt. Shared Hosting könnte einen Build (Node, Astro, Next …) auch gar nicht ausführen. So bleibt das CMS klein, sicher und für jede Website wiederverwendbar.

---

## Installation auf dem Webhoster (z. B. Plesk)

**Voraussetzungen:** PHP 8.0 oder neuer. Empfohlen sind die PHP-Erweiterungen *GD* (verkleinert Bilder und wandelt sie in WebP um) und *cURL*. Beide sind bei praktisch jedem Hoster aktiv. Apache mit `.htaccess` ist Standard bei Plesk.

1. Release bauen (siehe [Entwicklung](#entwicklung)) oder `release/flaty-cms-<version>.zip` verwenden.
2. Im Plesk-Dateimanager einen Ordner anlegen, z. B. `httpdocs/cms`, die Zip hochladen und dort **entpacken**. Alternativ den Inhalt von `dist/` per FTP hochladen.
3. `config.sample.php` nach **`config.php`** kopieren und anpassen:
   - Benutzer und Passwörter (`users`)
   - Webhook-URL (`webhook.url`)
   - API-Schlüssel für den Website-Build (`content_api_key`)
4. Prüfen, dass PHP in die Ordner `data/` und `uploads/` schreiben darf (bei Plesk ist das Standard).
5. `https://deine-domain.de/cms/` aufrufen und anmelden.

Eigene Subdomain (z. B. `cms.deine-domain.de`) funktioniert genauso: den Inhalt dort ins Hauptverzeichnis legen.

### Ordner auf dem Server

```
cms/
├── index.html, assets/   Oberfläche (statisch)
├── api.php               einziger PHP-Einstiegspunkt
├── core/                 PHP-Code (per .htaccess gesperrt)
├── config.php            ← deine Einstellungen (wird nie überschrieben)
├── data/                 ← Inhalte, Sitzungen, Protokolle (per .htaccess gesperrt)
│   ├── posts/<id>.json   Beiträge
│   ├── entries/<typ>/    weitere Sammlungen, z. B. entries/team/<id>.json
│   ├── singles/<typ>.json  einzelne Inhalte, z. B. Öffnungszeiten
│   ├── versions/<id>/    frühere Stände je Eintrag
│   └── trash/<id>.json   Papierkorb
├── uploads/              ← Bilder & PDFs (öffentlich, damit die Website sie laden kann)
└── branding/             ← Logo, Favicon, eigenes CSS (optional, siehe „Aussehen anpassen“)
```

### Updates einspielen

Neue Version hochladen und alles überschreiben. Das Release enthält **keine** `config.php` und keine Inhalte in `data/`, `uploads/` oder `branding/`, deshalb gehen dabei weder Zugangsdaten noch Beiträge oder Logos verloren.

---

## Konfiguration (`config.php`)

Alle Optionen sind in [`server/config.sample.php`](server/config.sample.php) kommentiert. Die wichtigsten:

| Option | Bedeutung |
|---|---|
| `branding` | Name, Logo, Farbe, Texte und Ansprechpartner, siehe [Aussehen anpassen](#aussehen-anpassen-white-labeling). |
| `types` | Inhaltstypen und ihre Felder, siehe [Inhaltstypen](#inhaltstypen). Ohne Angabe gibt es nur Beiträge. |
| `fields` | Felder im Beitragsformular ausblenden, z. B. SEO oder Tags (nur ohne `types`, sonst dort per `standard`). |
| `users` | `'benutzername' => ['password' => '…', 'name' => 'Anzeigename']`. Das Passwort darf im Klartext stehen oder als Hash von `password_hash()`. Wird ein Passwort geändert, wird der Benutzer sofort überall abgemeldet. |
| `webhook.url` | Wird beim Veröffentlichen und beim Klick auf „Website aktualisieren“ aufgerufen. |
| `webhook.deploy_on_publish` | `false` = Veröffentlichen löst kein Website-Update aus, nur der Button in der Seitenleiste. |
| `webhook.secret` | Optional. Signiert die Anfrage, Header `X-Flaty-Signature: sha256=<HMAC>`. |
| `webhook.headers` / `webhook.body` | Optional, z. B. für GitHub oder Coolify (siehe unten). |
| `content_api_key` | Schlüssel für die Content-API. Leer = API deaktiviert. |
| `data_dir` | Speicherort der Inhalte. Am sichersten außerhalb des Web-Verzeichnisses, z. B. `dirname(__DIR__) . '/cms-data'`. |
| `max_upload_mb`, `image_max_width`, `image_quality` | Upload-Grenze und Bildverarbeitung. |
| `trash_days` | Tage, nach denen Einträge im Papierkorb endgültig gelöscht werden (Standard 30, `0` = nie). |
| `max_versions` | Wie viele frühere Stände je Eintrag aufgehoben werden (Standard 30, `0` = keine Versionen). |

---

## Inhaltstypen

Ein CMS für viele verschiedene Websites: Welche Inhalte es gibt, steht in `config.php` unter `types`. Die Oberfläche zeigt jeden Typ in der Navigation (in dieser Reihenfolge, der erste ist die Startseite) und baut das passende Formular. Es gibt zwei Arten:

- **Sammlungen** mit vielen Einträgen, z. B. Beiträge, Team, Termine, Referenzen. Mit Liste, Suche, Entwürfen, Papierkorb und Versionen.
- **Einzelne Inhalte** (`'single' => true`), z. B. Öffnungszeiten, Kontaktdaten oder die Texte der Startseite. Ein Formular ohne Liste. „Speichern“ veröffentlicht sofort; Versionen gibt es auch hier.

```php
'types' => [
    'posts',                                   // Beiträge wie bisher

    'team' => [
        'label'    => 'Team',                  // Navigation
        'singular' => 'Person',                // „Person bearbeiten“
        'plural'   => 'Personen',              // „3 Personen gefunden“ (Standard: label)
        'new'      => 'Neue Person',           // Knopf (Standard: „Person anlegen“)
        'icon'     => 'users',
        'title'    => 'Name',                  // Beschriftung des Titelfelds
        'sort'     => 'manual',                // Reihenfolge per Ziehen/Pfeilen
        'fields'   => [
            'role'  => ['type' => 'text', 'label' => 'Funktion', 'required' => true],
            'photo' => ['type' => 'image', 'label' => 'Foto', 'help' => 'Bitte im Hochformat'],
            'email' => ['type' => 'email', 'label' => 'E-Mail', 'width' => 'half'],
            'phone' => ['type' => 'tel', 'label' => 'Telefon', 'width' => 'half'],
            'bio'   => ['type' => 'richtext', 'label' => 'Über mich'],
        ],
    ],

    'events' => [
        'label' => 'Termine', 'singular' => 'Termin', 'new' => 'Neuer Termin', 'icon' => 'calendar',
        'sort'     => 'start',                 // nach Feld „start“ (mit „-start“ absteigend)
        'standard' => ['slug', 'featured_image', 'content' => ['label' => 'Beschreibung', 'required' => false]],
        'fields'   => [
            'start'  => ['type' => 'datetime', 'label' => 'Beginn', 'required' => true, 'width' => 'half'],
            'place'  => ['type' => 'text', 'label' => 'Ort'],
            'price'  => ['type' => 'number', 'label' => 'Preis (€)', 'min' => 0, 'step' => 0.5],
            'kids'   => ['type' => 'toggle', 'label' => 'Für Kinder geeignet'],
            'photos' => ['type' => 'gallery', 'label' => 'Fotos', 'max' => 12],
            'flyer'  => ['type' => 'file', 'label' => 'Flyer (PDF)'],
        ],
    ],

    'hours' => [
        'label' => 'Öffnungszeiten', 'icon' => 'clock', 'single' => true,
        'fields' => [
            'rows' => ['type' => 'list', 'label' => 'Zeiten', 'add' => 'Tag hinzufügen', 'fields' => [
                'day'  => ['type' => 'text', 'label' => 'Tag', 'required' => true],
                'time' => ['type' => 'text', 'label' => 'Uhrzeit'],
            ]],
            'note' => 'textarea',               // Kurzform: nur der Feldtyp
        ],
    ],
],
```

Der Schlüssel (`team`, `events` …) erscheint in der Adresse (`#/team`) und in der Content-API: Kleinbuchstaben, Ziffern, `-` und `_`. `media` und `trash` sind vergeben.

### Optionen eines Inhaltstyps

| Option | Bedeutung |
|---|---|
| `label`, `singular`, `plural`, `new` | Bezeichnungen in Navigation, Überschriften und Meldungen |
| `icon` | Symbol in der Navigation: `file-text`, `file`, `folder`, `newspaper`, `users`, `user`, `calendar`, `clock`, `briefcase`, `star`, `image`, `images`, `map-pin`, `phone`, `mail`, `house`, `tag`, `book-open`, `award`, `utensils`, `shopping-bag`, `info`, `heart`, `megaphone`, `message-square`, `building`, `graduation-cap`, `trophy`, `music`, `car`, `wrench`, `leaf`, `list`, `quote`, `package`, `ticket`, `camera`, `handshake`, `euro`, `globe`, `link`, `layout-grid` |
| `single` | `true` = einzelner Inhalt statt Sammlung |
| `title` | Beschriftung des Titelfelds, z. B. `'Name'`, oder `['label' => …, 'help' => …, 'placeholder' => …]`. Einzelne Inhalte haben keinen Titel. |
| `standard` | Eingebaute Felder, die der Typ verwendet (siehe unten). Beiträge haben alle, andere Typen keine. |
| `fields` | Eigene Felder (siehe unten) |
| `sort` | Reihenfolge in Liste und Content-API: `newest` (Standard), `oldest`, `title`, `manual` (von Hand sortieren) oder ein eigenes Feld, z. B. `start` bzw. `-start` für absteigend |

**Eingebaute Felder** (`standard`): `slug`, `date`, `tags`, `featured_image`, `content` (großer Editor), `seo`, `og`. Als Liste (`['slug', 'content']`) oder mit eigener Beschriftung (`'content' => 'Beschreibung'` bzw. `['label' => …, 'help' => …]`). `content` ist bei Beiträgen Pflicht, sonst nur mit `'required' => true`. Einzelne Inhalte können `slug`, `date` und `tags` nicht verwenden.

### Feldtypen

| Typ | Eingabe | In der Content-API |
|---|---|---|
| `text`, `textarea` | Textzeile bzw. mehrzeilig, optional `max` (Zeichen) | Text |
| `richtext` | kleiner Editor mit Formatierung | HTML, Bild-URLs absolut |
| `number` | Zahl, optional `min`, `max`, `step` | Zahl |
| `date`, `datetime`, `time` | Datum, Datum + Uhrzeit, Uhrzeit | `2027-07-04`, `2027-07-04T14:00`, `14:00` |
| `url`, `email`, `tel` | Link (`https://`, `mailto:`, `tel:`, `/pfad`), E-Mail, Telefon | Text |
| `select` | Auswahl aus `options` (Liste oder `['wert' => 'Anzeige']`), mit `'multiple' => true` mehrere | Wert bzw. Liste von Werten |
| `toggle` | Ja/Nein-Schalter | `true` / `false` |
| `image` | ein Bild mit Bildbeschreibung | `{"src": "https://…", "alt": "…"}` |
| `gallery` | mehrere Bilder, sortierbar, optional `max` | Liste von `{"src", "alt"}` |
| `file` | eine Datei aus der Mediathek, z. B. PDF | absolute URL |
| `tags` | freie Stichwörter, optional `max` | Liste von Texten |
| `list` | wiederholbare Zeilen mit eigenen `fields` (Felder aller Typen außer `richtext`, `gallery`, `tags`, `list`), optional `min`, `max`, `add` | Liste von Objekten |

Für jedes Feld außerdem: `label`, `help` (Hilfetext unter dem Feld, z. B. „Bilder bitte im Querformat“), `placeholder`, `required`, `width => 'half'` (zwei Felder nebeneinander) und `default` (Startwert für neue Einträge bei einfachen Feldtypen).

### Gut zu wissen

- **Fehler in der Config legen nichts lahm.** Ein unbekannter Feldtyp, ein vergebener Schlüssel oder eine falsche Option wird übersprungen. Angemeldete Benutzer sehen oben einen Hinweis mit der genauen Stelle, außerdem steht er im PHP-Fehlerlog.
- **Felder umbenennen oder entfernen ist gefahrlos.** Werte von Feldern, die nicht mehr in der Config stehen, bleiben in den Dateien erhalten, werden aber nicht mehr angezeigt und nicht mehr über die Content-API ausgeliefert. Kommt das Feld zurück, sind die Werte wieder da.
- **Speicherorte:** Beiträge in `data/posts/`, andere Sammlungen in `data/entries/<typ>/`, einzelne Inhalte in `data/singles/<typ>.json`. Eigene Felder stehen in jedem Eintrag unter `fields`.
- Ohne `types` verhält sich alles wie vorher: nur Beiträge, Bezeichnungen aus `branding.labels`, ausgeblendete Felder aus `fields`.

---

## Schreiben

- **„/“ tippen** öffnet ein Menü für Überschriften, Listen, Bilder, Button, Hinweisbox, Zitat, YouTube-Video und Trennlinie.
- **Bilder** einfach in den Editor ziehen oder einfügen (Strg/⌘+V). Sie werden hochgeladen, verkleinert und als WebP gespeichert. Ein Klick aufs Bild zeigt die **Bildbeschreibung (Alt-Text)**. Fehlt sie, ist das Bild gestrichelt markiert.
- **Strg/⌘+S** speichert, **Strg/⌘+K** setzt einen Link.
- **Entwürfe speichern sich selbst**, sobald man kurz aufhört zu tippen. Veröffentlichte Beiträge speichern sich nicht selbst, damit nichts Halbfertiges auf die Website kommt.
- Zusätzlich hält der Browser eine **Sicherungskopie**. Bricht die Verbindung ab oder wird der Tab geschlossen, bietet das Formular beim nächsten Öffnen an, den Text wiederherzustellen.
- **Tags** werden beim Tippen aus den vorhandenen vorgeschlagen, so entstehen keine doppelten Schreibweisen.
- Unter „SEO & Social Media“ zeigt eine **Vorschau**, wie der Beitrag bei Google und beim Teilen aussieht, mit Hinweis auf die passende Textlänge. Die Meta-Beschreibung darf bis zu 320 Zeichen lang sein, ideal sind 70–155 (Google kürzt längere Texte meist).

### Papierkorb und Versionen

- **Löschen** legt einen Eintrag in den Papierkorb. Direkt danach lässt es sich mit „Rückgängig“ ungeschehen machen, später über die Seite **Papierkorb**. Wiederhergestellt wird als Entwurf, damit nichts ungewollt wieder online geht.
- Liegt ein Eintrag länger als `trash_days` im Papierkorb, wird er endgültig gelöscht, zusammen mit seinen Versionen.
- **Versionen** (Uhr-Symbol im Formular): Beim Veröffentlichen, Zurückziehen und Wechsel der bearbeitenden Person wird der bisherige Stand immer aufgehoben, beim Schreiben höchstens alle 10 Minuten. „Diesen Stand übernehmen“ lädt eine Version ins Formular. Gespeichert wird erst danach, und der Stand davor bleibt ebenfalls als Version erhalten.

---

## Aussehen anpassen (White-Labeling)

Damit sich das CMS für Kundinnen und Kunden wie „ihr eigenes“ anfühlt, lässt sich in `config.php` fast alles Sichtbare anpassen. Alles ist optional.

```php
'branding' => [
    'name'          => 'Gärtnerei Müller',
    'logo'          => 'branding/logo.svg',
    'show_name'     => false,                 // Name steht schon im Logo
    'favicon'       => 'branding/favicon.png',
    'primary_color' => '#2f6f3e',
    'website_url'   => 'https://gaertnerei-mueller.de',
    'welcome'       => 'Hier pflegst du die Neuigkeiten für gaertnerei-mueller.de',
    'support'       => ['name' => 'Agentur Beispiel', 'email' => 'hilfe@agentur.de', 'phone' => '+49 40 123456'],
    'labels'        => ['post' => 'Meldung', 'posts' => 'Meldungen', 'new_post' => 'Neue Meldung'],
],
'fields' => ['seo' => false, 'og' => false],
```

| Option | Wirkung |
|---|---|
| `name` | Name in Seitenleiste, Login-Seite, Browser-Tab und im Webhook (`site`). Ersetzt das ältere `site_name`, das weiterhin funktioniert. |
| `logo`, `show_name` | Logo oben links und auf der Login-Seite. Mit `show_name => false` erscheint nur das Logo. |
| `favicon` | Icon im Browser-Tab. |
| `primary_color` | Farbe von Buttons und aktiver Navigation (Hex, z. B. `#2f6f3e`). Die Schrift darauf wird automatisch hell oder dunkel, damit sie lesbar bleibt. |
| `custom_css` | Eigene CSS-Datei, wird zuletzt geladen und kann alles überschreiben, z. B. `:root { --radius: 0; }`. |
| `website_url` | Link „Website ansehen“ in der Seitenleiste. |
| `welcome` | Text auf der Login-Seite. |
| `support` | Ansprechpartner (`name`, `email`, `phone`, `url`) in der Seitenleiste und auf der Login-Seite. |
| `labels` | Bezeichnungen statt „Beitrag“/„Beiträge“/„Neuer Beitrag“. `new_post` ist ein eigenes Feld, weil der Artikel wechselt (Neuer Beitrag, Neue Meldung, Neues Projekt). |

**Dateien** für Logo, Favicon und CSS in den Ordner `branding/` im CMS-Verzeichnis legen (z. B. per Plesk-Dateimanager). Erlaubt sind für Bilder SVG, PNG, JPG, WebP und GIF (Favicon zusätzlich ICO), für `custom_css` nur `.css`. Statt eines Pfads geht auch eine `https://`-Adresse. Nach dem Austausch einer Datei lädt der Browser die neue Version automatisch.

Ungültige Angaben (falsche Farbe, Datei nicht gefunden) legen das CMS nicht lahm: Sie werden ignoriert und im PHP-Fehlerlog vermerkt.

### Felder ausblenden

Viele Redaktionen brauchen nicht alle Felder. Mit `fields` werden sie im Beitragsformular ausgeblendet. Mit [Inhaltstypen](#inhaltstypen) geht das genauer über `standard`; `fields` gilt dann nur für `posts`, solange dort kein `standard` steht.

| Feld | Inhalt |
|---|---|
| `slug` | Adresse auf der Website. Ausgeblendet wird sie weiter automatisch aus dem Titel erzeugt. |
| `date` | Datum, das auf der Website angezeigt wird |
| `tags` | Tags (blendet auch den Tag-Filter in der Liste aus) |
| `featured_image` | Titelbild |
| `seo` | Meta-Titel, Meta-Description, Keywords |
| `og` | Social-Media-Vorschau (Open Graph) |

Titel und Inhalt sind immer sichtbar. Ausgeblendete Felder behalten vorhandene Werte und werden weiter über die Content-API ausgeliefert.

---

## Website-Build anbinden

### 1. Content-API

```bash
curl -H "Authorization: Bearer <content_api_key>" \
  "https://deine-domain.de/cms/api.php?action=content"
```

| Aufruf | Ergebnis |
|---|---|
| `?action=content` | alle **veröffentlichten** Beiträge, neueste zuerst (nach `date`, sonst `publishedAt`), unter `posts` |
| `?action=content&limit=10&offset=0` | Seitenweise |
| `?action=content&slug=mein-beitrag` | ein einzelner Beitrag |
| `?action=content&type=team` | alle veröffentlichten Einträge einer Sammlung unter `entries`, in der Reihenfolge aus `sort`; `limit`, `offset`, `slug` und `id` gehen auch hier |
| `?action=content&type=hours` | ein einzelner Inhalt, direkt als Objekt |
| `?action=content-all` | alles auf einmal: `{"content": {"posts": […], "team": […], "hours": {…}}}` |

Statt `Authorization: Bearer …` geht auch der Header `X-API-Key: …`. Entwürfe werden nie ausgeliefert.

Antwort (gekürzt):

```json
{
  "success": true,
  "data": {
    "posts": [
      {
        "id": "…", "title": "…", "slug": "mein-beitrag", "status": "published",
        "content": "<p>HTML aus dem Editor … <img src=\"https://deine-domain.de/cms/uploads/…webp\"></p>",
        "featuredImage": "https://deine-domain.de/cms/uploads/…webp", "featuredImageAlt": "…",
        "tags": [], "date": "2026-02-21", "publishedAt": "…", "updatedAt": "…",
        "metaTitle": "…", "metaDescription": "…", "keywords": [], "ogTitle": "…", "ogDescription": "…", "ogImage": "…"
      }
    ],
    "total": 12, "limit": 12, "offset": 0,
    "baseUrl": "https://deine-domain.de/cms"
  }
}
```

Bild-URLs sind absolut. Der Build kann sie direkt verlinken oder herunterladen und mit der Website ausliefern. Leere Felder fehlen in der Antwort, z. B. `featuredImageAlt`, wenn keine Bildbeschreibung eingetragen ist.

Einträge anderer Inhaltstypen sehen genauso aus und haben zusätzlich `type` und ihre eigenen Felder unter `fields` (Format siehe [Feldtypen](#feldtypen)):

```json
{
  "success": true,
  "data": {
    "type": "team",
    "entries": [
      {
        "id": "…", "type": "team", "title": "Anna Beispiel", "slug": "anna-beispiel", "status": "published",
        "fields": {
          "role": "Trainerin",
          "photo": { "src": "https://deine-domain.de/cms/uploads/…webp", "alt": "Porträt" },
          "email": "anna@example.org"
        },
        "createdAt": "…", "updatedAt": "…", "publishedAt": "…"
      }
    ],
    "total": 4, "limit": 4, "offset": 0,
    "baseUrl": "https://deine-domain.de/cms"
  }
}
```

Einzelne Inhalte haben weder Titel noch Status: `{"id": "single-hours", "type": "hours", "fields": {…}, "updatedAt": "…"}`.

Besondere Elemente im `content`, die die Website gestalten sollte:

| HTML | Element |
|---|---|
| `<a class="btn" href="…">` | Button |
| `<div class="callout">…</div>` | Hinweisbox |
| `<div data-youtube-video><iframe src="https://www.youtube-nocookie.com/embed/…"></iframe></div>` | YouTube-Video (ohne Cookies bis zum Abspielen) |

### 2. Webhook

Das CMS ruft den Webhook auf, wenn jemand

- einen Eintrag **veröffentlicht**, Änderungen an einem veröffentlichten Eintrag übernimmt („Änderungen veröffentlichen“), ihn **zurückzieht**, einen veröffentlichten Eintrag in den **Papierkorb** legt oder ihn mit „Rückgängig“ zurückholt (abschaltbar mit `'deploy_on_publish' => false`),
- oder in der Seitenleiste auf **„Website aktualisieren“** klickt.

Entwürfe lösen nichts aus, sie betreffen die Website nicht. Zwischen zwei Aufrufen liegen mindestens 20 Sekunden; was in dieser Zeit veröffentlicht wird, holt die Oberfläche danach automatisch nach.

Standard-Payload:

```http
POST <webhook.url>
Content-Type: application/json
X-Flaty-Event: deploy
X-Flaty-Deploy-Id: d1765450000000
X-Flaty-Signature: sha256=<HMAC-SHA256 des Bodys mit webhook.secret>

{"event":"deploy","source":"flaty-cms","site":"…","timestamp":"…","triggeredBy":"…",
 "publishedPosts":12,"publishedEntries":19,
 "contentUrl":"https://deine-domain.de/cms/api.php?action=content",
 "contentAllUrl":"https://deine-domain.de/cms/api.php?action=content-all",
 "deployId":"d1765450000000",
 "callbackUrl":"https://deine-domain.de/cms/api.php?action=deploy-callback&token=…&deploy=d1765450000000"}
```

Antwortet der Empfänger nicht mit 2xx, zeigt das CMS einen Fehler an. In einem eigenen `webhook.body` lassen sich die Werte als Platzhalter einsetzen: `{{callbackUrl}}`, `{{contentUrl}}`, `{{contentAllUrl}}`, `{{deployId}}`, `{{site}}`, `{{triggeredBy}}`, `{{timestamp}}`, `{{publishedPosts}}` (nur Beiträge), `{{publishedEntries}}` (alle Sammlungen).

### 3. Rückmeldung vom Build (optional)

Meldet der Build an die `callbackUrl` zurück, wie es läuft, zeigt das CMS statt „ausgelöst“ den echten Stand: „Website wird aktualisiert …“, „Online seit 18:52“ oder „Aktualisierung fehlgeschlagen“ mit Fehlermeldung und Link zum Log. Im Formular steht dann außerdem, ob ein Eintrag schon auf der Website ist. Das schaltet sich mit der ersten Rückmeldung von selbst ein, es gibt nichts zu konfigurieren.

```bash
curl -X POST "$CALLBACK_URL" -H "Content-Type: application/json" \
  -d '{"status":"success","message":"Build in 42 s","url":"https://…/logs/123"}'
```

| Feld | Werte |
|---|---|
| `status` (auch `state`, `conclusion`) | `building`, `success` oder `failed`. Gängige Schreibweisen anderer Dienste gehen auch, z. B. `failure`, `cancelled`, `ready`, `error`. |
| `message` | optional, z. B. die Fehlermeldung |
| `url` | optional, Link zum Build-Log |

Parameter gehen als JSON, Formular (`-d status=success`) oder in der URL. Rückmeldungen zu einem älteren Build werden ignoriert, wenn inzwischen ein neuerer ausgelöst wurde. Kommt 30 Minuten lang nichts, zeigt das CMS „Keine Rückmeldung“.

Für Dienste, bei denen man die Adresse fest eintragen muss (z. B. Benachrichtigungen in Netlify oder Coolify), in `config.php` einen eigenen `webhook.callback_token` setzen und `https://deine-domain.de/cms/api.php?action=deploy-callback&token=<callback_token>` verwenden.

### Beispiel GitHub Actions

```php
'webhook' => [
    'url'     => 'https://api.github.com/repos/OWNER/REPO/dispatches',
    'headers' => [
        'Authorization' => 'Bearer <GitHub-Token mit Contents: write>',
        'Accept'        => 'application/vnd.github+json',
    ],
    'body'    => [
        'event_type'     => 'cms-deploy',
        'client_payload' => ['callback_url' => '{{callbackUrl}}'],
    ],
],
```

```yaml
# .github/workflows/deploy.yml im Website-Repository
on:
  repository_dispatch:
    types: [cms-deploy]
  workflow_dispatch:
jobs:
  build:
    runs-on: ubuntu-latest
    env:
      CALLBACK_URL: ${{ github.event.client_payload.callback_url }}
    steps:
      - if: env.CALLBACK_URL != ''
        run: curl -fsS -X POST "$CALLBACK_URL" -d status=building
      - uses: actions/checkout@v4
      - run: |
          curl -fsS -H "Authorization: Bearer ${{ secrets.CMS_API_KEY }}" \
            "https://deine-domain.de/cms/api.php?action=content" > content.json
      - run: npm ci && npm run build   # Build liest content.json
      # … danach per FTP/SFTP/rsync hochladen
      - if: always() && env.CALLBACK_URL != ''
        run: |
          curl -fsS -X POST "$CALLBACK_URL" \
            -d status=${{ job.status }} \
            -d url=${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}
```

**Coolify / Netlify / Vercel:** Deploy-Hook-URL als `webhook.url` eintragen, bei Coolify zusätzlich `'headers' => ['Authorization' => 'Bearer <token>']`. Für die Rückmeldung siehe `callback_token` oben.

**n8n:** Webhook-Node als Empfänger, die Signatur lässt sich mit `webhook.secret` prüfen. Am Ende des Workflows mit einem HTTP-Request-Node an `{{ $json.body.callbackUrl }}` zurückmelden.

---

## Entwicklung

Voraussetzungen: Node.js 20+ und PHP 8 lokal (`brew install php`).

```bash
npm install
cp server/config.sample.php server/config.php   # Passwort setzen!
npm run dev        # Oberfläche http://localhost:5173, PHP-Backend auf :8080
npm run build      # Typecheck + Build → dist/ und release/flaty-cms-<version>.zip
npm run preview    # gebaute Version aus dist/ testen (dist/config.php nötig)
```

| Ordner | Inhalt |
|---|---|
| `src/` | Oberfläche: React, Vite, Tailwind, shadcn/ui, TipTap. Wird zu statischen Dateien gebaut. |
| `server/` | PHP-Backend. Wird beim Build 1:1 nach `dist/` kopiert, ohne `config.php`, `data/` und `uploads/`. |
| `scripts/` | `dev.mjs` (Entwicklungsserver), `release.mjs` (Release zusammenstellen) |

Die Oberfläche nutzt Hash-URLs (`/cms/#/posts/…`) und relative Pfade. Dadurch läuft sie in jedem Unterordner ohne Rewrite-Regeln.

---

## Sicherheit

- `config.php`, `core/` und `data/` sind per `.htaccess` gesperrt. Zusätzlich hat jeder Eintrag eine zufällige UUID als Dateinamen.
- Anmeldung über PHP-Sessions (HttpOnly-Cookie, nur für den CMS-Ordner), CSRF-Token für alle Änderungen.
- Nach 8 Fehlversuchen pro IP ist der Login 15 Minuten gesperrt.
- Uploads: nur Bilder und PDFs, der Inhalt wird gegen die Endung geprüft. SVGs mit Skripten werden abgelehnt, und im Ordner `uploads/` wird nie PHP ausgeführt.

## Fehlersuche

| Problem | Lösung |
|---|---|
| „config.php fehlt“ | `config.sample.php` nach `config.php` kopieren. |
| Upload bricht bei großen Bildern ab | In Plesk unter *PHP-Einstellungen* `upload_max_filesize` und `post_max_size` erhöhen. |
| Speichern gibt HTTP 403 | Web-Firewall (ModSecurity) blockiert HTML im Request. In Plesk unter *Web Application Firewall* für die Domain lockern bzw. die Regel-ID ausschließen. |
| Content-API meldet „API-Key erforderlich“, obwohl er stimmt | Der Server reicht den `Authorization`-Header nicht weiter. Stattdessen `X-API-Key` verwenden. |
| Bild-URLs in der API zeigen auf die falsche Domain | `public_url` in `config.php` setzen. |

## Lizenz

Flaty CMS ist Open Source und steht unter der [MIT-Lizenz](LICENSE). Du darfst es kostenlos nutzen, verändern und weitergeben, auch kommerziell. Der Copyright-Hinweis und der Lizenztext müssen dabei in allen Kopien erhalten bleiben. Eine Gewährleistung gibt es nicht.
