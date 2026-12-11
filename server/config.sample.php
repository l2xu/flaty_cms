<?php
/**
 * Flaty CMS – Konfiguration
 *
 * Diese Datei nach „config.php“ kopieren und anpassen.
 * Da es eine PHP-Datei ist, kann sie niemand über den Browser auslesen.
 */

return [

	// Name, der oben in der Oberfläche und auf der Login-Seite steht
	'site_name' => 'Flaty CMS',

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

		// Optional: eigener JSON-Body statt des Standard-Payloads.
		// Beispiel GitHub „repository_dispatch“:
		// 'body' => ['event_type' => 'cms-deploy'],
		'body' => null,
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
];
