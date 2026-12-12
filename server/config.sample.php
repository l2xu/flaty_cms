<?php
/**
 * Flaty CMS – Konfiguration
 *
 * Diese Datei nach „config.php“ kopieren und anpassen.
 * Da es eine PHP-Datei ist, kann sie niemand über den Browser auslesen.
 */

return [

	// ── Aussehen (White-Labeling) ────────────────────────────────────────────
	// Alles optional. Bilder und CSS am besten in den Ordner „branding/“ legen –
	// den überschreiben Updates nicht. Statt eines Pfads geht auch eine https://-URL.
	'branding' => [
		// Name in Seitenleiste, Login-Seite und Browser-Tab
		'name' => 'Flaty CMS',

		// Logo (SVG, PNG, JPG, WebP), z. B. 'branding/logo.svg'
		'logo' => '',
		// Name neben dem Logo anzeigen? (false, wenn der Name schon im Logo steht)
		'show_name' => true,

		// Icon im Browser-Tab (ICO, PNG, SVG), z. B. 'branding/favicon.png'
		'favicon' => '',

		// Hauptfarbe für Buttons und Navigation als Hex-Wert, z. B. '#2f6f3e'.
		// Die Schriftfarbe darauf (hell/dunkel) wird automatisch passend gewählt.
		'primary_color' => '',

		// Optional eigenes CSS für alles Weitere, z. B. 'branding/custom.css'
		'custom_css' => '',

		// Link „Website ansehen“ in der Seitenleiste
		'website_url' => '',

		// Text unter dem Namen auf der Login-Seite
		'welcome' => '',

		// Ansprechpartner, erscheint in der Seitenleiste und auf der Login-Seite.
		// Alle Angaben optional; ganz weglassen = kein Hilfe-Kasten.
		// 'support' => [
		// 	'name'  => 'Deine Agentur',
		// 	'email' => 'hilfe@agentur.de',
		// 	'phone' => '+49 40 123456',
		// 	'url'   => 'https://agentur.de/hilfe',
		// ],

		// Bezeichnungen für Beiträge, z. B. „Meldung“ / „Meldungen“ / „Neue Meldung“.
		// Erscheint in Navigation, Überschriften und Meldungen. Mit „types“ geht das auch dort
		// ('label', 'singular', 'new') – für weitere Inhaltstypen wie Termine oder Team.
		'labels' => [
			'post' => 'Beitrag',
			'posts' => 'Beiträge',
			'new_post' => 'Neuer Beitrag',
		],
	],

	// ── Inhaltstypen ─────────────────────────────────────────────────────────
	// Welche Inhalte es gibt und welche Felder sie haben. Reihenfolge = Navigation,
	// der erste Typ ist die Startseite. Ohne „types“ gibt es nur Beiträge.
	// Alle Optionen und Feldtypen: README, Abschnitt „Inhaltstypen“.
	// 'types' => [
	// 	'posts',                                  // Beiträge wie bisher
	//
	// 	'team' => [                               // Sammlung: viele Einträge
	// 		'label' => 'Team', 'singular' => 'Person', 'plural' => 'Personen', 'new' => 'Neue Person',
	// 		'icon' => 'users', 'title' => 'Name', 'sort' => 'manual',
	// 		'fields' => [
	// 			'role'  => ['type' => 'text', 'label' => 'Funktion', 'required' => true],
	// 			'photo' => ['type' => 'image', 'label' => 'Foto', 'help' => 'Bitte im Hochformat'],
	// 			'email' => ['type' => 'email', 'label' => 'E-Mail', 'width' => 'half'],
	// 			'phone' => ['type' => 'tel', 'label' => 'Telefon', 'width' => 'half'],
	// 		],
	// 	],
	//
	// 	'hours' => [                              // einzelner Inhalt: ein Formular
	// 		'label' => 'Öffnungszeiten', 'icon' => 'clock', 'single' => true,
	// 		'fields' => [
	// 			'rows' => ['type' => 'list', 'label' => 'Zeiten', 'add' => 'Tag hinzufügen', 'fields' => [
	// 				'day'  => ['type' => 'text', 'label' => 'Tag', 'required' => true],
	// 				'time' => ['type' => 'text', 'label' => 'Uhrzeit'],
	// 			]],
	// 			'note' => ['type' => 'textarea', 'label' => 'Hinweis'],
	// 		],
	// 	],
	// ],

	// ── Felder im Beitragsformular ───────────────────────────────────────────
	// false blendet ein Feld aus. Titel und Inhalt sind immer sichtbar.
	// Ausgeblendete Felder behalten vorhandene Werte und bleiben in der Content-API.
	// Gilt für Beiträge ohne eigenes 'standard' in „types“.
	'fields' => [
		'slug' => true,            // Adresse (wird sonst automatisch aus dem Titel erzeugt)
		'date' => true,            // Datum auf der Website
		'tags' => true,
		'featured_image' => true,  // Titelbild
		'seo' => true,             // Meta-Titel, Meta-Description, Keywords
		'og' => true,              // Social-Media-Vorschau (Open Graph)
	],

	// ── Benutzer ─────────────────────────────────────────────────────────────
	// Benutzername => Passwort und Anzeigename.
	// Das Passwort darf im Klartext stehen oder als Hash (empfohlen), z. B. erzeugt mit:
	//   php -r "echo password_hash('mein-passwort', PASSWORD_DEFAULT);"
	// Wird ein Passwort geändert, wird der Benutzer überall abgemeldet.
	// Solange das Passwort „bitte-aendern“ lautet, ist kein Login möglich.
	'users' => [
		'admin' => [
			'password' => 'bitte-aendern',
			'name'     => 'Administrator',
		],
		// 'redaktion' => [
		// 	'password' => '$2y$10$…',
		// 	'name'     => 'Redaktion',
		// ],
	],

	// Wie lange eine Anmeldung ohne Aktivität gültig bleibt (Stunden)
	'session_hours' => 8,

	// ── Webhook: Button „Website aktualisieren“ ─────────────────────────────
	// Das CMS ruft diese URL auf. Was danach passiert (Website bauen und
	// hochladen), erledigt das System dahinter – z. B. GitHub Actions,
	// Coolify, Netlify/Vercel Build Hook oder ein n8n-Workflow.
	'webhook' => [
		'url'    => '',
		'method' => 'POST',

		// Optional: Damit signiert das CMS jede Anfrage (Header X-Flaty-Signature:
		// sha256=<HMAC des Bodys>). Der Empfänger kann so prüfen, dass sie echt ist.
		'secret' => '',

		// Optional: zusätzliche Header, z. B. für Coolify oder GitHub
		// 'headers' => ['Authorization' => 'Bearer DEIN_TOKEN'],
		'headers' => [],

		// Optional: eigener JSON-Body statt des Standard-Payloads. Platzhalter werden
		// ersetzt: {{callbackUrl}}, {{contentUrl}}, {{deployId}}, {{site}},
		// {{triggeredBy}}, {{timestamp}}, {{publishedPosts}}.
		// Beispiel GitHub „repository_dispatch“:
		// 'body' => [
		// 	'event_type' => 'cms-deploy',
		// 	'client_payload' => ['callback_url' => '{{callbackUrl}}'],
		// ],
		'body' => null,

		// Beim Veröffentlichen, Zurückziehen und Löschen veröffentlichter Inhalte
		// die Website gleich mit aktualisieren. false = nur über „Website aktualisieren“.
		'deploy_on_publish' => true,

		// Optional: fester Schlüssel für die Rückmelde-Adresse des Builds
		// (api.php?action=deploy-callback&token=…). Nur nötig, wenn du die Adresse
		// fest in einem anderen Dienst eintragen willst – sonst wird er automatisch
		// erzeugt und im Payload als callbackUrl mitgeschickt.
		'callback_token' => '',
	],

	// ── Content-API für den Website-Build ───────────────────────────────────
	// Ohne Schlüssel ist die API deaktiviert. Langen Zufallswert verwenden, z. B.:
	//   php -r "echo bin2hex(random_bytes(24));"
	// Abruf: GET <cms-url>/api.php?action=content  mit Header  Authorization: Bearer <key>
	'content_api_key' => '',

	// Öffentliche Adresse dieses CMS-Ordners (ohne / am Ende). Leer lassen =
	// automatisch erkennen. Nur setzen, wenn die Bild-URLs in der API falsch sind.
	// 'public_url' => 'https://cms.example.com',
	'public_url' => '',

	// ── Speicherorte & Medien ────────────────────────────────────────────────
	// Ordner für Beiträge, Sitzungen und Protokolle. Standard: „data“ neben dieser
	// Datei (per .htaccess gesperrt). Noch sicherer: ein Ordner außerhalb des
	// Web-Verzeichnisses, z. B. dirname(__DIR__) . '/cms-data'
	'data_dir' => __DIR__ . '/data',

	// Maximale Dateigröße für Uploads in MB (der Server kann weniger erlauben)
	'max_upload_mb' => 10,

	// Bilder werden auf diese Breite verkleinert und als WebP gespeichert
	'image_max_width' => 1500,
	'image_quality'   => 85,

	// ── Papierkorb & Versionen ───────────────────────────────────────────────
	// Gelöschte Beiträge landen im Papierkorb und werden nach so vielen Tagen
	// endgültig entfernt (0 = erst, wenn jemand den Papierkorb leert)
	'trash_days' => 30,

	// Frühere Stände je Beitrag, die sich wiederherstellen lassen (0 = aus).
	// Beim Schreiben wird höchstens alle 10 Minuten ein Stand gesichert,
	// beim Veröffentlichen und Zurückziehen immer.
	'max_versions' => 30,
];
