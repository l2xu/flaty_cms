<?php
/**
 * Flaty CMS – öffentliche, schreibgeschützte Content-API für den Website-Build.
 *
 *   GET api.php?action=content                      → veröffentlichte Beiträge (wie früher, Schlüssel „posts“)
 *   GET api.php?action=content&type=team            → veröffentlichte Einträge einer Sammlung („entries“)
 *   GET api.php?action=content&type=team&limit=10&offset=0
 *   GET api.php?action=content&type=posts&slug=mein-beitrag   (oder &id=…)
 *   GET api.php?action=content&type=oeffnungszeiten → ein einzelner Inhalt
 *   GET api.php?action=content-all                  → alles auf einmal
 *
 * Authentifizierung per API-Key (config.php → content_api_key):
 *   Authorization: Bearer <key>   oder   X-API-Key: <key>
 *
 * Medienpfade (uploads/…) werden in absolute URLs umgewandelt, damit der
 * Build die Bilder herunterladen oder direkt verlinken kann.
 */

defined('FLATY') || exit;

function cors_headers(): array
{
	return [
		'Access-Control-Allow-Origin' => '*',
		'Access-Control-Allow-Methods' => 'GET, OPTIONS',
		'Access-Control-Allow-Headers' => 'Authorization, X-API-Key, Content-Type',
		'Access-Control-Max-Age' => '86400',
	];
}

function require_api_key(): void
{
	$key = (string) config('content_api_key');
	if ($key === '' || $key === SAMPLE_PASSWORD) {
		throw new HttpError('Content-API ist deaktiviert (config.php → content_api_key setzen).', 403);
	}

	$given = request_header('X-API-Key');
	if ($given === '') {
		$auth = request_header('Authorization');
		if (preg_match('/^Bearer\s+(.+)$/i', $auth, $m)) {
			$given = trim($m[1]);
		}
	}

	if ($given === '' || !hash_equals($key, $given)) {
		header('WWW-Authenticate: Bearer realm="Flaty Content API"');
		throw new HttpError('Gültiger API-Key erforderlich.', 401);
	}
}

/** uploads/… → https://example.com/cms/uploads/… */
function absolute_media_url(string $value): string
{
	return strpos($value, 'uploads/') === 0 ? base_url() . '/' . $value : $value;
}

/** Bilder und Links im HTML des Editors */
function absolutize_html(string $html): string
{
	return preg_replace('/(\s(?:src|href)=")uploads\//i', '$1' . base_url() . '/uploads/', $html) ?? $html;
}

/** Medienpfade in eingebauten und eigenen Feldern in absolute URLs umwandeln */
function absolutize_entry(array $type, array $entry): array
{
	foreach (['featuredImage', 'ogImage'] as $field) {
		if (isset($entry[$field]) && is_string($entry[$field])) {
			$entry[$field] = absolute_media_url($entry[$field]);
		}
	}
	if (isset($entry['content']) && is_string($entry['content'])) {
		$entry['content'] = absolutize_html($entry['content']);
	}
	if ($type['fields']) {
		$values = is_array($entry['fields'] ?? null) ? $entry['fields'] : [];
		$entry['fields'] = (object) public_field_values($type['fields'], $values);
	}
	return $entry;
}

/**
 * Nur Felder, die in config.php stehen – mit absoluten Medien-URLs.
 * Werte entfernter Felder bleiben gespeichert, werden aber nicht mehr ausgeliefert.
 */
function public_field_values(array $definitions, array $values): array
{
	$out = [];
	foreach ($definitions as $field) {
		$key = $field['key'];
		if (!array_key_exists($key, $values)) {
			continue;
		}
		$value = $values[$key];
		switch ($field['type']) {
			case 'image':
				if (is_array($value) && isset($value['src'])) {
					$value['src'] = absolute_media_url((string) $value['src']);
				}
				break;
			case 'gallery':
				$value = array_map(function ($image) {
					if (is_array($image) && isset($image['src'])) {
						$image['src'] = absolute_media_url((string) $image['src']);
					}
					return $image;
				}, is_array($value) ? $value : []);
				break;
			case 'file':
				$value = is_string($value) ? absolute_media_url($value) : $value;
				break;
			case 'richtext':
				$value = is_string($value) ? absolutize_html($value) : $value;
				break;
			case 'list':
				$value = array_map(function ($row) use ($field) {
					return (object) public_field_values($field['fields'], is_array($row) ? $row : []);
				}, is_array($value) ? $value : []);
				break;
		}
		$out[$key] = $value;
	}
	return $out;
}

function public_entry(array $type, array $entry): array
{
	unset($entry['updatedBy'], $entry['order']); // intern
	if ($type['single']) {
		unset($entry['status'], $entry['title'], $entry['slug'], $entry['author'], $entry['publishedAt']);
	}
	return absolutize_entry($type, $entry);
}

/** Veröffentlichte Einträge einer Sammlung in der Reihenfolge aus config.php */
function published_entries(array $type): array
{
	$entries = array_values(array_filter(all_entries($type['key']), 'is_published'));
	return array_map(function (array $entry) use ($type) {
		return public_entry($type, $entry);
	}, sort_entries($type, $entries));
}

function public_single(array $type): array
{
	return public_entry($type, find_single($type));
}

function content_preflight(): void
{
	if (request_method() === 'OPTIONS') {
		http_response_code(204);
		foreach (cors_headers() as $name => $value) {
			header("{$name}: {$value}");
		}
		exit;
	}
	require_method('GET');
	require_api_key();
}

function handle_content_api(): void
{
	content_preflight();

	// Ohne type: Beiträge im alten Format (Schlüssel „posts“)
	$typeKey = query('type');
	$legacy = $typeKey === '';
	if ($legacy && !isset(content_types()['posts'])) {
		throw new HttpError('Bitte den Inhaltstyp angeben, z. B. ?action=content&type=' . array_key_first(content_types()) . ' (oder ?action=content-all für alles).', 404);
	}
	$type = require_type($legacy ? 'posts' : $typeKey);

	if ($type['single']) {
		json_ok(public_single($type), 200, cors_headers());
	}

	$slug = query('slug');
	$id = query('id');
	if ($slug !== '' || $id !== '') {
		foreach (published_entries($type) as $entry) {
			if (($slug !== '' && ($entry['slug'] ?? '') === $slug) || ($id !== '' && $entry['id'] === $id)) {
				json_ok($entry, 200, cors_headers());
			}
		}
		throw new HttpError('Eintrag nicht gefunden.', 404);
	}

	$limit = query('limit');
	$offset = query('offset');
	if ($limit !== '' && (!ctype_digit($limit) || (int) $limit < 1 || (int) $limit > 1000)) {
		throw new HttpError('Ungültiger limit-Parameter (1–1000).', 400);
	}
	if ($offset !== '' && !ctype_digit($offset)) {
		throw new HttpError('Ungültiger offset-Parameter.', 400);
	}

	$entries = published_entries($type);
	$total = count($entries);
	$offsetValue = (int) $offset;
	$limitValue = $limit === '' ? $total : (int) $limit;

	$result = $legacy ? [] : ['type' => $type['key']];
	$result[$legacy ? 'posts' : 'entries'] = array_slice($entries, $offsetValue, $limitValue);
	json_ok($result + [
		'total' => $total,
		'limit' => $limitValue,
		'offset' => $offsetValue,
		'baseUrl' => base_url(),
		'generatedAt' => now_iso(),
	], 200, cors_headers());
}

/** Alle Inhaltstypen auf einmal: Sammlungen als Liste, einzelne Inhalte als Objekt */
function handle_content_all(): void
{
	content_preflight();
	$content = [];
	foreach (content_types() as $key => $type) {
		$content[$key] = $type['single'] ? public_single($type) : published_entries($type);
	}
	json_ok([
		'content' => $content,
		'baseUrl' => base_url(),
		'generatedAt' => now_iso(),
	], 200, cors_headers());
}
