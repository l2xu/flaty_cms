<?php
/**
 * Flaty CMS – Beiträge als JSON-Dateien in data/posts/<id>.json
 */

defined('FLATY') || exit;

const POST_STATUSES = ['draft', 'published'];

function posts_dir(): string
{
	return data_dir('posts');
}

function valid_post_id(string $id): bool
{
	return (bool) preg_match('/^[a-zA-Z0-9-]{1,64}$/', $id);
}

function post_file(string $id): string
{
	if (!valid_post_id($id)) {
		throw new HttpError('Ungültige Beitrags-ID.', 400);
	}
	return posts_dir() . '/' . $id . '.json';
}

/**
 * Ältere Versionen haben Medien unter /api/media/serve/ verlinkt.
 * Diese Pfade werden beim Lesen auf uploads/ umgeschrieben.
 */
function normalize_post(array $post): array
{
	foreach (['content', 'featuredImage', 'ogImage'] as $field) {
		if (isset($post[$field]) && is_string($post[$field])) {
			$post[$field] = str_replace('/api/media/serve/', 'uploads/', $post[$field]);
		}
	}
	return drop_empty_metadata($post);
}

/**
 * PHP liest ein leeres JSON-Objekt ({}) als leeres Array und würde es als [] zurückschreiben.
 * Die Oberfläche erwartet für metadata aber ein Objekt – leere Werte deshalb weglassen.
 */
function drop_empty_metadata(array $post): array
{
	$meta = $post['metadata'] ?? null;
	// Liste statt Objekt (array_is_list gibt es erst ab PHP 8.1)
	$isList = is_array($meta) && array_keys($meta) === range(0, count($meta) - 1);
	if (array_key_exists('metadata', $post) && (!is_array($meta) || $meta === [] || $isList)) {
		unset($post['metadata']);
	}
	return $post;
}

function all_posts(): array
{
	$posts = [];
	foreach (glob(posts_dir() . '/*.json') ?: [] as $file) {
		$post = read_json_file($file);
		if (is_array($post) && isset($post['id'])) {
			$posts[] = normalize_post($post);
		}
	}
	usort($posts, function ($a, $b) {
		return strcmp((string) ($b['createdAt'] ?? ''), (string) ($a['createdAt'] ?? ''));
	});
	return $posts;
}

function find_post(string $id): ?array
{
	$post = read_json_file(post_file($id));
	return is_array($post) ? normalize_post($post) : null;
}

function require_post(string $id): array
{
	$post = find_post($id);
	if ($post === null) {
		throw new HttpError('Beitrag nicht gefunden.', 404);
	}
	return $post;
}

function store_post(array $post): void
{
	write_json_file(post_file($post['id']), drop_empty_metadata($post));
}

/** Löscht einen Beitrag und gibt ihn zurück (z. B. um zu prüfen, ob er online war). */
function delete_post(string $id): array
{
	$post = require_post($id);
	if (!@unlink(post_file($id))) {
		throw new HttpError('Beitrag konnte nicht gelöscht werden.', 500);
	}
	if (is_published($post)) {
		mark_content_changed();
	}
	return $post;
}

function is_published(?array $post): bool
{
	return is_array($post) && ($post['status'] ?? '') === 'published';
}

/** Slug, der von keinem anderen Beitrag verwendet wird. */
function unique_slug(string $slug, string $ownId): string
{
	$taken = [];
	foreach (all_posts() as $post) {
		if ($post['id'] !== $ownId) {
			$taken[(string) ($post['slug'] ?? '')] = true;
		}
	}
	$candidate = $slug;
	$n = 2;
	while (isset($taken[$candidate])) {
		$candidate = $slug . '-' . $n++;
	}
	return $candidate;
}

// ── Validierung ──────────────────────────────────────────────────────────────

/**
 * Prüft die Eingaben eines Beitrags (entspricht dem Zod-Schema im Frontend).
 * Gibt nur bekannte Felder zurück.
 */
function validate_post_input(array $input, bool $isNew): array
{
	$errors = [];
	$out = [];

	$strings = [
		// Feld => [Pflicht, Maximallänge]
		'title' => [$isNew, 200],
		'slug' => [false, 120],
		'content' => [$isNew, null],
		'author' => [false, 100],
		'excerpt' => [false, 500],
		'featuredImage' => [false, 500],
		'date' => [false, 30],
		'metaTitle' => [false, 70],
		'metaDescription' => [false, 160],
		'ogTitle' => [false, 95],
		'ogDescription' => [false, 200],
		'ogImage' => [false, 500],
	];

	foreach ($strings as $field => [$required, $max]) {
		if (!array_key_exists($field, $input) || $input[$field] === null) {
			if ($required) {
				$errors[$field] = 'Pflichtfeld';
			}
			continue;
		}
		if (!is_string($input[$field])) {
			$errors[$field] = 'Muss Text sein';
			continue;
		}
		$value = $field === 'content' ? $input[$field] : trim($input[$field]);
		if ($required && trim($value) === '') {
			$errors[$field] = 'Pflichtfeld';
		} elseif ($max !== null && str_length($value) > $max) {
			$errors[$field] = "Maximal {$max} Zeichen";
		}
		$out[$field] = $value;
	}

	if (array_key_exists('status', $input)) {
		if (!in_array($input['status'], POST_STATUSES, true)) {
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
		$list = [];
		foreach ($input[$field] as $item) {
			if (is_string($item) && trim($item) !== '') {
				$list[] = trim($item);
			}
		}
		$out[$field] = array_values(array_unique($list));
	}

	if (array_key_exists('metadata', $input) && $input['metadata'] !== null) {
		if (!is_array($input['metadata'])) {
			$errors['metadata'] = 'Muss ein Objekt sein';
		} else {
			$out['metadata'] = $input['metadata'];
		}
	}

	if ($errors) {
		$first = array_key_first($errors);
		throw new HttpError("Eingaben ungültig: {$first} – {$errors[$first]}", 422, $errors);
	}

	return $out;
}

// ── Anlegen / Aktualisieren ──────────────────────────────────────────────────

function create_post(array $input, array $user): array
{
	$data = validate_post_input($input, true);
	$now = now_iso();
	$id = uuid_v4();

	$post = array_merge([
		'id' => $id,
		'author' => $user['name'],
		'status' => 'draft',
		'tags' => [],
	], $data, [
		'id' => $id,
		'createdAt' => $now,
		'updatedAt' => $now,
	]);

	$post['slug'] = unique_slug(slugify(($data['slug'] ?? '') !== '' ? $data['slug'] : $data['title']), $id);
	if ($post['status'] === 'published') {
		$post['publishedAt'] = $now;
	}

	store_post($post);
	if (is_published($post)) {
		mark_content_changed();
	}
	return $post;
}

function update_post(string $id, array $input): array
{
	$existing = require_post($id);
	$data = validate_post_input($input, false);
	$now = now_iso();

	$post = array_merge($existing, $data, [
		'id' => $existing['id'],
		'createdAt' => $existing['createdAt'] ?? $now,
		'updatedAt' => $now,
	]);

	// Slug bleibt stabil, solange er nicht ausdrücklich geändert wird –
	// sonst würden sich veröffentlichte URLs bei jeder Titeländerung verschieben.
	if (array_key_exists('slug', $data) && $data['slug'] !== '') {
		$post['slug'] = unique_slug(slugify($data['slug']), $id);
	} elseif (empty($existing['slug'])) {
		$post['slug'] = unique_slug(slugify($post['title'] ?? ''), $id);
	}

	if (($post['status'] ?? 'draft') === 'published' && empty($post['publishedAt'])) {
		$post['publishedAt'] = $now;
	}

	// Leere optionale Felder entfernen, damit die JSON-Dateien sauber bleiben
	foreach (['excerpt', 'featuredImage', 'date', 'metaTitle', 'metaDescription', 'ogTitle', 'ogDescription', 'ogImage'] as $field) {
		if (isset($post[$field]) && $post[$field] === '') {
			unset($post[$field]);
		}
	}

	store_post($post);
	// Entwürfe betreffen die Website nicht – nur veröffentlichte (oder gerade zurückgezogene) Beiträge
	if (is_published($existing) || is_published($post)) {
		mark_content_changed();
	}
	return $post;
}

// ── Medien-Verweise in Beiträgen ─────────────────────────────────────────────

function post_uses_file(array $post, string $filename): bool
{
	$needle = 'uploads/' . $filename;
	foreach (['content', 'featuredImage', 'ogImage'] as $field) {
		if (isset($post[$field]) && is_string($post[$field]) && strpos($post[$field], $needle) !== false) {
			return true;
		}
	}
	return false;
}

function posts_using_file(string $filename): array
{
	$result = [];
	foreach (all_posts() as $post) {
		if (post_uses_file($post, $filename)) {
			$result[] = [
				'id' => $post['id'],
				'title' => $post['title'] ?? '',
				'slug' => $post['slug'] ?? '',
				'status' => $post['status'] ?? 'draft',
			];
		}
	}
	return $result;
}

/**
 * Ersetzt Verweise nach dem Umbenennen einer Datei.
 * @return bool true, wenn ein veröffentlichter Beitrag betroffen war
 */
function replace_file_references(string $old, string $new): bool
{
	$touchedPublished = false;
	foreach (all_posts() as $post) {
		if (!post_uses_file($post, $old)) {
			continue;
		}
		foreach (['content', 'featuredImage', 'ogImage'] as $field) {
			if (isset($post[$field]) && is_string($post[$field])) {
				$post[$field] = str_replace('uploads/' . $old, 'uploads/' . $new, $post[$field]);
			}
		}
		$post['updatedAt'] = now_iso();
		store_post($post);
		$touchedPublished = $touchedPublished || is_published($post);
	}
	return $touchedPublished;
}

/**
 * Entfernt Bilder und Titelbilder, die auf eine gelöschte Datei zeigen.
 * @return bool true, wenn ein veröffentlichter Beitrag betroffen war
 */
function remove_file_references(string $filename): bool
{
	$touchedPublished = false;
	$quoted = preg_quote('uploads/' . $filename, '/');
	foreach (all_posts() as $post) {
		if (!post_uses_file($post, $filename)) {
			continue;
		}
		if (isset($post['content']) && is_string($post['content'])) {
			$post['content'] = preg_replace('/<img\b[^>]*\bsrc="[^"]*' . $quoted . '"[^>]*>/i', '', $post['content']) ?? $post['content'];
		}
		foreach (['featuredImage', 'ogImage'] as $field) {
			if (isset($post[$field]) && is_string($post[$field]) && strpos($post[$field], 'uploads/' . $filename) !== false) {
				unset($post[$field]);
			}
		}
		$post['updatedAt'] = now_iso();
		store_post($post);
		$touchedPublished = $touchedPublished || is_published($post);
	}
	return $touchedPublished;
}
