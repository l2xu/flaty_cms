<?php
/**
 * Flaty CMS – Einträge aller Inhaltstypen als JSON-Dateien
 *
 *   data/posts/<id>.json            Beiträge (wie in älteren Versionen)
 *   data/entries/<typ>/<id>.json    Einträge weiterer Sammlungen, z. B. Team
 *   data/singles/<typ>.json         einzelne Inhalte, z. B. Öffnungszeiten
 *
 * Eigene Felder aus config.php stehen im Eintrag unter „fields“.
 */

defined('FLATY') || exit;

const ENTRY_STATUSES = ['draft', 'published'];

/** Eingebaute Textfelder: Feld => [Maximallänge] */
const STANDARD_STRING_FIELDS = [
	'slug' => 120,
	'author' => 100,
	'excerpt' => 500,
	'featuredImage' => 500,
	'featuredImageAlt' => 300,
	'date' => 30,
	'metaTitle' => 70,
	'metaDescription' => 160,
	'ogTitle' => 95,
	'ogDescription' => 200,
	'ogImage' => 500,
];

// ── Dateien ──────────────────────────────────────────────────────────────────

function entries_dir(string $typeKey): string
{
	if (!preg_match(TYPE_KEY_PATTERN, $typeKey)) {
		throw new HttpError('Ungültiger Inhaltstyp.', 400);
	}
	return $typeKey === 'posts' ? data_dir('posts') : data_dir('entries/' . $typeKey);
}

function valid_entry_id(string $id): bool
{
	return (bool) preg_match('/^[a-zA-Z0-9_-]{1,64}$/', $id);
}

function entry_file(string $typeKey, string $id): string
{
	if (!valid_entry_id($id)) {
		throw new HttpError('Ungültige ID.', 400);
	}
	return entries_dir($typeKey) . '/' . $id . '.json';
}

/**
 * Ältere Versionen haben Medien unter /api/media/serve/ verlinkt.
 * Diese Pfade werden beim Lesen auf uploads/ umgeschrieben.
 */
function normalize_entry(array $entry, string $typeKey): array
{
	$entry['type'] = $typeKey;
	foreach (['content', 'featuredImage', 'ogImage'] as $field) {
		if (isset($entry[$field]) && is_string($entry[$field])) {
			$entry[$field] = str_replace('/api/media/serve/', 'uploads/', $entry[$field]);
		}
	}
	return drop_empty_objects($entry);
}

/**
 * PHP liest ein leeres JSON-Objekt ({}) als leeres Array und würde es als [] zurückschreiben.
 * Die Oberfläche erwartet für metadata und fields aber Objekte – leere Werte deshalb weglassen.
 */
function drop_empty_objects(array $entry): array
{
	foreach (['metadata', 'fields'] as $key) {
		if (!array_key_exists($key, $entry)) {
			continue;
		}
		$value = $entry[$key];
		if (!is_array($value) || $value === [] || is_list_array($value)) {
			unset($entry[$key]);
		}
	}
	return $entry;
}

/** array_is_list gibt es erst ab PHP 8.1 */
function is_list_array(array $value): bool
{
	return $value === [] || array_keys($value) === range(0, count($value) - 1);
}

/** Alle Einträge einer Sammlung, neueste zuerst */
function all_entries(string $typeKey): array
{
	$entries = [];
	foreach (glob(entries_dir($typeKey) . '/*.json') ?: [] as $file) {
		$entry = read_json_file($file);
		if (is_array($entry) && isset($entry['id'])) {
			$entries[] = normalize_entry($entry, $typeKey);
		}
	}
	usort($entries, function ($a, $b) {
		return strcmp((string) ($b['createdAt'] ?? ''), (string) ($a['createdAt'] ?? ''));
	});
	return $entries;
}

function find_entry(string $typeKey, string $id): ?array
{
	$entry = read_json_file(entry_file($typeKey, $id));
	return is_array($entry) ? normalize_entry($entry, $typeKey) : null;
}

function require_entry(string $typeKey, string $id): array
{
	$entry = find_entry($typeKey, $id);
	if ($entry === null) {
		throw new HttpError('Eintrag nicht gefunden.', 404);
	}
	return $entry;
}

function store_entry(array $entry): void
{
	$entry = drop_empty_objects($entry);
	if (($entry['type'] ?? '') === '' ) {
		throw new HttpError('Eintrag ohne Inhaltstyp.', 500);
	}
	if (str_starts_with_compat((string) $entry['id'], 'single-')) {
		write_json_file(single_file(substr((string) $entry['id'], 7)), $entry);
		return;
	}
	write_json_file(entry_file($entry['type'], $entry['id']), $entry);
}

function str_starts_with_compat(string $haystack, string $needle): bool
{
	return strncmp($haystack, $needle, strlen($needle)) === 0;
}

function is_published(?array $entry): bool
{
	return is_array($entry) && ($entry['status'] ?? '') === 'published';
}

/** Slug, der von keinem anderen Eintrag desselben Typs verwendet wird. */
function unique_slug(string $typeKey, string $slug, string $ownId): string
{
	$slug = $slug !== '' ? $slug : 'eintrag';
	$taken = [];
	foreach (all_entries($typeKey) as $entry) {
		if ($entry['id'] !== $ownId) {
			$taken[(string) ($entry['slug'] ?? '')] = true;
		}
	}
	$candidate = $slug;
	$n = 2;
	while (isset($taken[$candidate])) {
		$candidate = $slug . '-' . $n++;
	}
	return $candidate;
}

// ── Einzelne Inhalte ─────────────────────────────────────────────────────────

function single_id(string $typeKey): string
{
	return 'single-' . $typeKey;
}

function single_file(string $typeKey): string
{
	if (!preg_match(TYPE_KEY_PATTERN, $typeKey)) {
		throw new HttpError('Ungültiger Inhaltstyp.', 400);
	}
	return data_dir('singles') . '/' . $typeKey . '.json';
}

/** Gespeicherter Stand eines einzelnen Inhalts – oder ein leerer, wenn noch nie gespeichert */
function find_single(array $type): array
{
	$stored = read_json_file(single_file($type['key']));
	$entry = is_array($stored) ? $stored : [];
	$entry['id'] = single_id($type['key']);
	$entry['status'] = 'published';
	return normalize_entry($entry, $type['key']);
}

function save_single(array $type, array $input, array $user, bool $forceVersion = false): array
{
	$existing = find_single($type);
	$isNew = !isset($existing['updatedAt']);
	$data = validate_entry_input($type, $input, $isNew);
	unset($data['title'], $data['slug'], $data['status'], $data['tags'], $data['date']);
	$now = now_iso();

	$entry = array_merge($existing, $data, [
		'id' => single_id($type['key']),
		'type' => $type['key'],
		'status' => 'published',
		'createdAt' => $existing['createdAt'] ?? $now,
		'updatedAt' => $now,
		'updatedBy' => $user['name'],
	]);
	$entry = merge_custom_fields($type, $existing, $entry, $data);
	$entry = drop_empty_strings($entry);

	if (!$isNew) {
		remember_version($existing, $entry, $user, $forceVersion);
	}
	store_entry($entry);
	mark_content_changed();
	return normalize_entry($entry, $type['key']);
}

/** Alle gespeicherten einzelnen Inhalte (für Medien-Verweise) */
function all_singles(): array
{
	$result = [];
	foreach (content_types() as $type) {
		if ($type['single'] && is_file(single_file($type['key']))) {
			$result[] = find_single($type);
		}
	}
	return $result;
}

/** Einträge aller Sammlungen und alle einzelnen Inhalte */
function every_entry(): array
{
	$all = [];
	foreach (content_types() as $type) {
		if (!$type['single']) {
			foreach (all_entries($type['key']) as $entry) {
				$all[] = $entry;
			}
		}
	}
	return array_merge($all, all_singles());
}

/** Eintrag einer Sammlung oder einzelner Inhalt – je nach Typ */
function require_any_entry(array $type, string $id): array
{
	if ($type['single']) {
		if ($id !== '' && $id !== single_id($type['key'])) {
			throw new HttpError('Eintrag nicht gefunden.', 404);
		}
		return find_single($type);
	}
	return require_entry($type['key'], $id);
}

// ── Validierung ──────────────────────────────────────────────────────────────

/**
 * Prüft die Eingaben eines Eintrags (entspricht dem Zod-Schema im Frontend).
 * Gibt nur bekannte Felder zurück. Eigene Felder stehen unter „fields“.
 */
function validate_entry_input(array $type, array $input, bool $isNew): array
{
	$errors = [];
	$out = [];

	// Titel (bei einzelnen Inhalten nicht nötig)
	if (!$type['single'] && array_key_exists('title', $input) && $input['title'] !== null) {
		if (!is_string($input['title'])) {
			$errors['title'] = 'Muss Text sein';
		} else {
			$title = trim($input['title']);
			if ($title === '') {
				$errors['title'] = 'Pflichtfeld';
			} elseif (str_length($title) > 200) {
				$errors['title'] = 'Maximal 200 Zeichen';
			}
			$out['title'] = $title;
		}
	} elseif (!$type['single'] && $isNew) {
		$errors['title'] = 'Pflichtfeld';
	}

	// Inhalt (Editor)
	$contentRequired = $isNew && !empty($type['standard']['content']['required']);
	if (array_key_exists('content', $input) && $input['content'] !== null) {
		if (!is_string($input['content'])) {
			$errors['content'] = 'Muss Text sein';
		} else {
			if (!empty($type['standard']['content']['required']) && !html_has_content($input['content'])) {
				$errors['content'] = 'Pflichtfeld';
			}
			$out['content'] = $input['content'];
		}
	} elseif ($contentRequired) {
		$errors['content'] = 'Pflichtfeld';
	}

	foreach (STANDARD_STRING_FIELDS as $field => $max) {
		if (!array_key_exists($field, $input) || $input[$field] === null) {
			continue;
		}
		if (!is_string($input[$field])) {
			$errors[$field] = 'Muss Text sein';
			continue;
		}
		$value = trim($input[$field]);
		if (str_length($value) > $max) {
			$errors[$field] = "Maximal {$max} Zeichen";
		}
		$out[$field] = $value;
	}

	if (array_key_exists('status', $input)) {
		if (!in_array($input['status'], ENTRY_STATUSES, true)) {
			$errors['status'] = 'Ungültiger Status';
		} else {
			$out['status'] = $input['status'];
		}
	}

	foreach (['tags', 'keywords'] as $field) {
		if (!array_key_exists($field, $input) || $input[$field] === null) {
			continue;
		}
		if (!is_array($input[$field])) {
			$errors[$field] = 'Muss eine Liste sein';
			continue;
		}
		$out[$field] = clean_string_list($input[$field]);
	}

	if (array_key_exists('metadata', $input) && $input['metadata'] !== null) {
		if (!is_array($input['metadata'])) {
			$errors['metadata'] = 'Muss ein Objekt sein';
		} else {
			$out['metadata'] = $input['metadata'];
		}
	}

	if (array_key_exists('fields', $input) && $input['fields'] !== null) {
		if (!is_array($input['fields'])) {
			$errors['fields'] = 'Muss ein Objekt sein';
		} else {
			$out['fields'] = clean_fields($type['fields'], $input['fields'], 'fields', $errors);
		}
	}

	if ($errors) {
		$first = array_key_first($errors);
		$message = strpos($first, 'fields.') === 0 ? $errors[$first] : "{$first} – {$errors[$first]}";
		throw new HttpError("Eingaben ungültig: {$message}", 422, $errors);
	}
	return $out;
}

/** Steht im HTML des Editors mehr als leere Absätze? */
function html_has_content(string $html): bool
{
	if (preg_match('/<(img|iframe|hr|a)\b/i', $html)) {
		return true;
	}
	return trim(html_entity_decode(strip_tags($html), ENT_QUOTES | ENT_HTML5, 'UTF-8'), " \t\n\r\0\x0B\xC2\xA0") !== '';
}

function clean_string_list(array $items): array
{
	$list = [];
	foreach ($items as $item) {
		if (is_string($item) && trim($item) !== '') {
			$list[] = trim($item);
		}
	}
	return array_values(array_unique($list));
}

/**
 * Prüft eigene Felder. Leere Werte fallen weg, unbekannte Schlüssel werden ignoriert.
 * Fehler landen in $errors unter dem Pfad (z. B. fields.zeiten.2.tag).
 */
function clean_fields(array $definitions, array $values, string $path, array &$errors): array
{
	$out = [];
	foreach ($definitions as $field) {
		$key = $field['key'];
		$fieldPath = "{$path}.{$key}";
		$value = clean_field_value($field, $values[$key] ?? null, $fieldPath, $errors);
		if ($value === null) {
			if ($field['required'] && !isset($errors[$fieldPath])) {
				$errors[$fieldPath] = "{$field['label']}: Pflichtfeld";
			}
			continue;
		}
		$out[$key] = $value;
	}
	return $out;
}

/** Bereinigter Wert eines Felds oder null, wenn leer bzw. ungültig */
function clean_field_value(array $field, $value, string $path, array &$errors)
{
	$fail = function (string $message) use (&$errors, $path, $field) {
		$errors[$path] = "{$field['label']}: {$message}";
		return null;
	};
	if ($value === null || $value === '' || $value === []) {
		return null;
	}

	switch ($field['type']) {
		case 'text':
		case 'textarea':
		case 'tel':
		case 'email':
		case 'url':
			if (!is_string($value) && !is_int($value) && !is_float($value)) {
				return $fail('muss Text sein');
			}
			$value = trim((string) $value);
			if ($value === '') {
				return null;
			}
			if (str_length($value) > $field['max']) {
				return $fail("höchstens {$field['max']} Zeichen");
			}
			if ($field['type'] === 'email' && !filter_var($value, FILTER_VALIDATE_EMAIL)) {
				return $fail('keine gültige E-Mail-Adresse');
			}
			if ($field['type'] === 'url' && !preg_match('#^(https?://\S+|mailto:\S+|tel:[\d+ ()/-]+|/\S*|\#\S*)$#i', $value)) {
				return $fail('muss mit https:// beginnen');
			}
			return $value;

		case 'richtext':
			if (!is_string($value)) {
				return $fail('muss Text sein');
			}
			return html_has_content($value) ? $value : null;

		case 'number':
			if (is_string($value) && is_numeric(trim($value))) {
				$value = trim($value) + 0;
			}
			if (!is_int($value) && !is_float($value)) {
				return $fail('muss eine Zahl sein');
			}
			if ($field['min'] !== null && $value < $field['min']) {
				return $fail("mindestens {$field['min']}");
			}
			if ($field['max'] !== null && $value > $field['max']) {
				return $fail("höchstens {$field['max']}");
			}
			return $value;

		case 'date':
			if (!is_string($value) || !preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $value, $m) || !checkdate((int) $m[2], (int) $m[3], (int) $m[1])) {
				return $fail('kein gültiges Datum');
			}
			return $value;

		case 'datetime':
			if (!is_string($value) || !preg_match('/^(\d{4})-(\d{2})-(\d{2})T([01]\d|2[0-3]):[0-5]\d$/', $value, $m) || !checkdate((int) $m[2], (int) $m[3], (int) $m[1])) {
				return $fail('kein gültiger Zeitpunkt');
			}
			return $value;

		case 'time':
			if (!is_string($value) || !preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $value)) {
				return $fail('keine gültige Uhrzeit');
			}
			return $value;

		case 'select':
			$allowed = array_column($field['options'], 'value');
			if ($field['multiple']) {
				if (!is_array($value)) {
					return $fail('muss eine Liste sein');
				}
				$selected = [];
				foreach ($value as $item) {
					if (!is_scalar($item) || !in_array((string) $item, $allowed, true)) {
						return $fail('ungültige Auswahl');
					}
					$selected[] = (string) $item;
				}
				$selected = array_values(array_unique($selected));
				return $selected ?: null;
			}
			if (!is_scalar($value) || !in_array((string) $value, $allowed, true)) {
				return $fail('ungültige Auswahl');
			}
			return (string) $value;

		case 'toggle':
			if (!is_bool($value)) {
				return $fail('muss ja oder nein sein');
			}
			return $value;

		case 'image':
			return clean_image($value, $fail);

		case 'gallery':
			if (!is_array($value) || !is_list_array($value)) {
				return $fail('muss eine Liste von Bildern sein');
			}
			$images = [];
			foreach ($value as $item) {
				$image = clean_image($item, $fail);
				if ($image === null && isset($errors[$path])) {
					return null;
				}
				if ($image !== null) {
					$images[] = $image;
				}
			}
			if ($field['max'] !== null && count($images) > $field['max']) {
				return $fail("höchstens {$field['max']} Bilder");
			}
			return $images ?: null;

		case 'file':
			if (!is_string($value) || !valid_media_reference(trim($value))) {
				return $fail('ungültige Datei');
			}
			return trim($value);

		case 'tags':
			if (!is_array($value)) {
				return $fail('muss eine Liste sein');
			}
			$list = clean_string_list($value);
			if ($field['max'] !== null && count($list) > $field['max']) {
				return $fail("höchstens {$field['max']} Einträge");
			}
			return $list ?: null;

		case 'list':
			if (!is_array($value) || !is_list_array($value)) {
				return $fail('muss eine Liste sein');
			}
			$rows = [];
			foreach ($value as $i => $row) {
				if (!is_array($row)) {
					return $fail('ungültige Zeile');
				}
				$rowErrors = [];
				$clean = clean_fields($field['fields'], $row, "{$path}.{$i}", $rowErrors);
				// Ganz leere Zeilen fallen weg; Pflichtfelder zählen nur in ausgefüllten Zeilen
				if (!$clean && !array_filter($rowErrors, function ($message) {
					return substr($message, -11) !== 'Pflichtfeld';
				})) {
					continue;
				}
				foreach ($rowErrors as $rowPath => $message) {
					$errors[$rowPath] = "{$field['label']}, Zeile " . ($i + 1) . " – {$message}";
				}
				$rows[] = $clean;
			}
			if ($field['min'] !== null && count($rows) < $field['min']) {
				return $fail("mindestens {$field['min']} Zeilen");
			}
			if ($field['max'] !== null && count($rows) > $field['max']) {
				return $fail("höchstens {$field['max']} Zeilen");
			}
			return $rows ?: null;
	}
	return $fail('unbekannter Feldtyp');
}

/** Bild: {src, alt} – src ist ein Pfad in uploads/ oder eine https://-Adresse */
function clean_image($value, callable $fail): ?array
{
	if (is_string($value)) {
		$value = ['src' => $value];
	}
	if (!is_array($value)) {
		return $fail('ungültiges Bild');
	}
	$src = trim((string) ($value['src'] ?? ''));
	if ($src === '') {
		return null;
	}
	if (!valid_media_reference($src)) {
		return $fail('ungültiges Bild');
	}
	$alt = is_string($value['alt'] ?? null) ? trim($value['alt']) : '';
	if (str_length($alt) > 300) {
		return $fail('Bildbeschreibung zu lang (höchstens 300 Zeichen)');
	}
	return $alt === '' ? ['src' => $src] : ['src' => $src, 'alt' => $alt];
}

function valid_media_reference(string $value): bool
{
	if (str_length($value) > 500) {
		return false;
	}
	if (preg_match('#^https?://\S+$#i', $value)) {
		return true;
	}
	return (bool) preg_match('#^uploads/[^/\\\\]+$#', $value) && strpos($value, '..') === false;
}

/**
 * Übernimmt die geprüften eigenen Felder. Werte von Feldern, die (noch) nicht in
 * config.php stehen, bleiben erhalten – so geht beim Umbauen nichts verloren.
 */
function merge_custom_fields(array $type, array $existing, array $entry, array $data): array
{
	if (!array_key_exists('fields', $data)) {
		$entry['fields'] = $existing['fields'] ?? [];
		return $entry;
	}
	$known = fields_by_key($type['fields']);
	$kept = array_diff_key(is_array($existing['fields'] ?? null) ? $existing['fields'] : [], $known);
	$entry['fields'] = array_merge($kept, $data['fields']);
	return $entry;
}

/** Leere optionale Textfelder entfernen, damit die JSON-Dateien sauber bleiben */
function drop_empty_strings(array $entry): array
{
	foreach (array_keys(STANDARD_STRING_FIELDS) as $field) {
		if ($field !== 'slug' && isset($entry[$field]) && $entry[$field] === '') {
			unset($entry[$field]);
		}
	}
	if (isset($entry['content']) && $entry['content'] === '' ) {
		unset($entry['content']);
	}
	return $entry;
}

// ── Anlegen / Aktualisieren ──────────────────────────────────────────────────

function create_entry(array $type, array $input, array $user): array
{
	$data = validate_entry_input($type, $input, true);
	$now = now_iso();
	$id = uuid_v4();

	$defaults = ['id' => $id, 'type' => $type['key'], 'author' => $user['name'], 'status' => 'draft'];
	if (isset($type['standard']['tags'])) {
		$defaults['tags'] = [];
	}
	$entry = array_merge($defaults, $data, [
		'id' => $id,
		'type' => $type['key'],
		'createdAt' => $now,
		'updatedAt' => $now,
		'updatedBy' => $user['name'],
	]);
	$entry = merge_custom_fields($type, [], $entry, $data);
	$entry = drop_empty_strings($entry);

	$entry['slug'] = unique_slug($type['key'], slugify(($data['slug'] ?? '') !== '' ? $data['slug'] : $data['title']), $id);
	if ($entry['status'] === 'published') {
		$entry['publishedAt'] = $now;
	}
	// Neue Einträge in Sammlungen mit eigener Reihenfolge kommen ans Ende
	if ($type['sort'] === 'manual') {
		$max = -1;
		foreach (all_entries($type['key']) as $other) {
			$max = max($max, (int) ($other['order'] ?? 0));
		}
		$entry['order'] = $max + 1;
	}

	store_entry($entry);
	if (is_published($entry)) {
		mark_content_changed();
	}
	return normalize_entry($entry, $type['key']);
}

function update_entry(array $type, string $id, array $input, ?array $user = null, bool $forceVersion = false): array
{
	$existing = require_entry($type['key'], $id);
	$data = validate_entry_input($type, $input, false);
	$now = now_iso();

	$entry = array_merge($existing, $data, [
		'id' => $existing['id'],
		'type' => $type['key'],
		'createdAt' => $existing['createdAt'] ?? $now,
		'updatedAt' => $now,
	]);
	if ($user !== null) {
		$entry['updatedBy'] = $user['name'];
	}
	$entry = merge_custom_fields($type, $existing, $entry, $data);

	// Slug bleibt stabil, solange er nicht ausdrücklich geändert wird –
	// sonst würden sich veröffentlichte URLs bei jeder Titeländerung verschieben.
	if (array_key_exists('slug', $data) && $data['slug'] !== '') {
		$entry['slug'] = unique_slug($type['key'], slugify($data['slug']), $id);
	} elseif (!empty($existing['slug'])) {
		$entry['slug'] = $existing['slug'];
	} else {
		$entry['slug'] = unique_slug($type['key'], slugify($entry['title'] ?? ''), $id);
	}

	if (($entry['status'] ?? 'draft') === 'published' && empty($entry['publishedAt'])) {
		$entry['publishedAt'] = $now;
	}
	$entry = drop_empty_strings($entry);

	remember_version($existing, $entry, $user, $forceVersion);
	store_entry($entry);
	// Entwürfe betreffen die Website nicht – nur veröffentlichte (oder gerade zurückgezogene) Einträge
	if (is_published($existing) || is_published($entry)) {
		mark_content_changed();
	}
	return normalize_entry($entry, $type['key']);
}

/**
 * Eigene Reihenfolge ('sort' => 'manual'): $ids in der neuen Reihenfolge.
 * Nicht genannte Einträge rutschen ans Ende.
 * @return bool true, wenn sich die Reihenfolge veröffentlichter Einträge geändert hat
 */
function reorder_entries(array $type, array $ids): bool
{
	if ($type['sort'] !== 'manual') {
		throw new HttpError("„{$type['label']}“ wird automatisch sortiert.", 400);
	}
	$entries = sort_entries($type, all_entries($type['key']));
	$position = [];
	foreach (array_values($ids) as $i => $id) {
		if (is_string($id)) {
			$position[$id] = $i;
		}
	}
	usort($entries, function ($a, $b) use ($position) {
		return ($position[$a['id']] ?? PHP_INT_MAX) <=> ($position[$b['id']] ?? PHP_INT_MAX);
	});

	$publishedChanged = false;
	foreach ($entries as $i => $entry) {
		if ((int) ($entry['order'] ?? -1) === $i) {
			continue;
		}
		$entry['order'] = $i;
		store_entry($entry);
		$publishedChanged = $publishedChanged || is_published($entry);
	}
	if ($publishedChanged) {
		mark_content_changed();
	}
	return $publishedChanged;
}

// ── Sortierung ───────────────────────────────────────────────────────────────

/** Vergleicht Texte so, wie man es im Deutschen erwartet (Ä bei A, nicht nach Z) */
function compare_text(string $a, string $b): int
{
	static $collator = null;
	if ($collator === null) {
		$collator = class_exists('Collator') ? new Collator('de_DE') : false;
	}
	if ($collator) {
		return (int) $collator->compare($a, $b);
	}
	$fold = function (string $s): string {
		$s = strtr($s, ['Ä' => 'A', 'Ö' => 'O', 'Ü' => 'U', 'ä' => 'a', 'ö' => 'o', 'ü' => 'u', 'ß' => 'ss']);
		return function_exists('mb_strtolower') ? mb_strtolower($s, 'UTF-8') : strtolower($s);
	};
	return strnatcmp($fold($a), $fold($b));
}

/** Sortiert Einträge wie in config.php festgelegt (für Content-API und Reihenfolge) */
function sort_entries(array $type, array $entries): array
{
	$sort = $type['sort'] ?? 'newest';
	$when = function (array $e): string {
		return (string) (($e['date'] ?? '') ?: (($e['publishedAt'] ?? '') ?: ($e['createdAt'] ?? '')));
	};

	usort($entries, function ($a, $b) use ($sort, $when) {
		switch ($sort) {
			case 'oldest':
				return strcmp($when($a), $when($b));
			case 'title':
				return compare_text((string) ($a['title'] ?? ''), (string) ($b['title'] ?? ''));
			case 'manual':
				return ((int) ($a['order'] ?? PHP_INT_MAX) <=> (int) ($b['order'] ?? PHP_INT_MAX))
					?: strcmp((string) ($a['createdAt'] ?? ''), (string) ($b['createdAt'] ?? ''));
			case 'newest':
				return strcmp($when($b), $when($a));
			default:
				$desc = $sort[0] === '-';
				$key = ltrim($sort, '-');
				$va = $a['fields'][$key] ?? null;
				$vb = $b['fields'][$key] ?? null;
				// Leere Werte immer ans Ende
				if ($va === null || $vb === null) {
					return ($va === null) <=> ($vb === null);
				}
				$cmp = (is_int($va) || is_float($va)) && (is_int($vb) || is_float($vb))
					? $va <=> $vb
					: compare_text((string) $va, (string) $vb);
				return $desc ? -$cmp : $cmp;
		}
	});
	return $entries;
}

// ── Medien-Verweise ──────────────────────────────────────────────────────────

function entry_uses_file(array $entry, string $filename): bool
{
	$json = json_encode($entry, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
	return is_string($json) && strpos($json, 'uploads/' . $filename) !== false;
}

function entries_using_file(string $filename): array
{
	$types = content_types();
	$result = [];
	foreach (every_entry() as $entry) {
		if (!entry_uses_file($entry, $filename)) {
			continue;
		}
		$type = $types[$entry['type']] ?? null;
		$result[] = [
			'id' => $entry['id'],
			'type' => $entry['type'],
			'typeLabel' => $type['singular'] ?? $entry['type'],
			'single' => (bool) ($type['single'] ?? false),
			'title' => $type && $type['single'] ? $type['label'] : (string) ($entry['title'] ?? ''),
			'slug' => (string) ($entry['slug'] ?? ''),
			'status' => (string) ($entry['status'] ?? 'draft'),
		];
	}
	return $result;
}

/**
 * Ersetzt Verweise nach dem Umbenennen einer Datei – in allen Feldern.
 * @return bool true, wenn ein veröffentlichter Eintrag betroffen war
 */
function replace_file_references(string $old, string $new): bool
{
	$touchedPublished = false;
	foreach (every_entry() as $entry) {
		if (!entry_uses_file($entry, $old)) {
			continue;
		}
		$entry = map_strings($entry, function (string $value) use ($old, $new) {
			return str_replace('uploads/' . $old, 'uploads/' . $new, $value);
		});
		$entry['updatedAt'] = now_iso();
		store_entry($entry);
		$touchedPublished = $touchedPublished || is_published($entry);
	}
	return $touchedPublished;
}

/**
 * Entfernt Bilder und Dateien, die auf eine gelöschte Datei zeigen – in allen Feldern.
 * @return bool true, wenn ein veröffentlichter Eintrag betroffen war
 */
function remove_file_references(string $filename): bool
{
	$touchedPublished = false;
	foreach (every_entry() as $entry) {
		if (!entry_uses_file($entry, $filename)) {
			continue;
		}
		$entry = strip_file_reference($entry, 'uploads/' . $filename);
		$entry['updatedAt'] = now_iso();
		store_entry($entry);
		$touchedPublished = $touchedPublished || is_published($entry);
	}
	return $touchedPublished;
}

/** Wendet $fn auf alle Texte in einem verschachtelten Array an */
function map_strings($value, callable $fn)
{
	if (is_string($value)) {
		return $fn($value);
	}
	if (is_array($value)) {
		foreach ($value as $key => $item) {
			$value[$key] = map_strings($item, $fn);
		}
	}
	return $value;
}

/** Entfernt Verweise auf $path: <img> im HTML, Bild-Objekte, Dateipfade */
function strip_file_reference($value, string $path)
{
	if (is_string($value)) {
		if ($value === $path) {
			return null;
		}
		if (strpos($value, $path) !== false && stripos($value, '<img') !== false) {
			$quoted = preg_quote($path, '/');
			return preg_replace('/<img\b[^>]*\bsrc="[^"]*' . $quoted . '"[^>]*>/i', '', $value) ?? $value;
		}
		return $value;
	}
	if (!is_array($value)) {
		return $value;
	}
	if (($value['src'] ?? null) === $path) {
		return null; // Bild-Objekt {src, alt}
	}
	$isList = is_list_array($value);
	foreach ($value as $key => $item) {
		$clean = strip_file_reference($item, $path);
		if ($clean === null) {
			unset($value[$key]);
			if (!$isList && $key === 'featuredImage') {
				unset($value['featuredImageAlt']);
			}
		} else {
			$value[$key] = $clean;
		}
	}
	return $isList ? array_values($value) : $value;
}
