<?php
/**
 * Flaty CMS – Papierkorb und Versionen
 *
 *   data/trash/<id>.json             gelöschte Einträge (mit type, deletedAt, deletedBy)
 *   data/versions/<id>/<version>.json frühere Stände eines Eintrags
 *                                     (einzelne Inhalte: <id> = single-<typ>)
 */

defined('FLATY') || exit;

/** Beim Tippen höchstens alle 10 Minuten einen Zwischenstand sichern */
const VERSION_INTERVAL_SECONDS = 600;

/** Felder, die eine Version enthält (und die sich beim Wiederherstellen übernehmen lassen) */
const VERSION_FIELDS = [
	'title', 'slug', 'content', 'excerpt', 'featuredImage', 'featuredImageAlt', 'tags', 'date',
	'metaTitle', 'metaDescription', 'keywords', 'ogTitle', 'ogDescription', 'ogImage', 'status', 'fields',
];

// ── Versionen ────────────────────────────────────────────────────────────────

function max_versions(): int
{
	return max(0, min(500, (int) config('max_versions')));
}

/** Ordner mit den Versionen eines Beitrags (wird nur beim Schreiben angelegt) */
function versions_path(string $id): string
{
	if (!valid_entry_id($id)) {
		throw new HttpError('Ungültige ID.', 400);
	}
	return rtrim((string) config('data_dir'), '/\\') . '/versions/' . $id;
}

function version_snapshot(array $post): array
{
	$snapshot = [];
	foreach (VERSION_FIELDS as $field) {
		if (array_key_exists($field, $post)) {
			$snapshot[$field] = $post[$field];
		}
	}
	return $snapshot;
}

/** Versionsdateien, neueste zuerst */
function version_files(string $id): array
{
	$files = glob(versions_path($id) . '/*.json') ?: [];
	rsort($files, SORT_STRING);
	return $files;
}

function version_summary(array $version): array
{
	$post = is_array($version['post'] ?? null) ? $version['post'] : [];
	// Wörter in Inhalt und eigenen Textfeldern
	$parts = [(string) ($post['content'] ?? '')];
	map_strings($post['fields'] ?? [], function (string $value) use (&$parts) {
		if (strpos($value, 'uploads/') !== 0) {
			$parts[] = $value;
		}
		return $value;
	});
	$text = trim(preg_replace('/\s+/u', ' ', strip_tags(str_replace('>', '> ', implode(' ', $parts)))) ?? '');
	return [
		'id' => (string) ($version['id'] ?? ''),
		'savedAt' => (string) ($version['savedAt'] ?? ''),
		'savedBy' => (string) ($version['savedBy'] ?? ''),
		'status' => (string) ($post['status'] ?? 'draft'),
		'title' => (string) ($post['title'] ?? ''),
		'words' => $text === '' ? 0 : count(preg_split('/\s+/u', $text) ?: []),
	];
}

function list_versions(string $id): array
{
	$list = [];
	foreach (version_files($id) as $file) {
		$version = read_json_file($file);
		if (is_array($version)) {
			$list[] = version_summary($version);
		}
	}
	return $list;
}

function find_version(string $id, string $versionId): array
{
	if (!preg_match('/^\d{8}T\d{6}-[a-f0-9]{6}$/', $versionId)) {
		throw new HttpError('Ungültige Version.', 400);
	}
	$version = read_json_file(versions_path($id) . '/' . $versionId . '.json');
	if (!is_array($version)) {
		throw new HttpError('Version nicht gefunden.', 404);
	}
	return $version;
}

/**
 * Sichert den bisherigen Stand, bevor ein Beitrag überschrieben wird.
 * Damit beim automatischen Speichern nicht hunderte Versionen entstehen,
 * gibt es während des Schreibens höchstens alle 10 Minuten eine neue –
 * beim Veröffentlichen, Zurückziehen, Wechsel der Person oder nach dem
 * Wiederherstellen eines älteren Stands ($force) immer.
 */
function remember_version(array $before, array $after, ?array $user, bool $force = false): void
{
	$limit = max_versions();
	if ($limit === 0) {
		return;
	}
	$snapshot = version_snapshot($before);
	if ($snapshot === version_snapshot($after)) {
		return;
	}

	$files = version_files($before['id']);
	$latest = $files ? read_json_file($files[0]) : null;
	if (is_array($latest) && ($latest['post'] ?? null) === $snapshot) {
		return; // genau dieser Stand ist schon gesichert
	}

	$important = $force
		|| ($before['status'] ?? 'draft') !== ($after['status'] ?? 'draft')
		|| is_published($before)
		|| ($user !== null && ($before['updatedBy'] ?? '') !== $user['name']);
	$latestAge = is_array($latest) ? time() - (int) strtotime((string) ($latest['createdAt'] ?? '')) : PHP_INT_MAX;
	if (!$important && $latestAge < VERSION_INTERVAL_SECONDS) {
		return;
	}

	$versionId = gmdate('Ymd\THis') . '-' . bin2hex(random_bytes(3));
	$dir = data_dir('versions/' . $before['id']);
	write_json_file($dir . '/' . $versionId . '.json', [
		'id' => $versionId,
		'createdAt' => now_iso(),
		'savedAt' => $before['updatedAt'] ?? '',
		'savedBy' => $before['updatedBy'] ?? ($before['author'] ?? ''),
		'post' => $snapshot,
	]);

	foreach (array_slice(version_files($before['id']), $limit) as $old) {
		@unlink($old);
	}
}

function delete_versions(string $id): void
{
	$dir = versions_path($id);
	foreach (glob($dir . '/*.json') ?: [] as $file) {
		@unlink($file);
	}
	@rmdir($dir);
}

// ── Papierkorb ───────────────────────────────────────────────────────────────

/** Tage, nach denen gelöschte Beiträge endgültig verschwinden (0 = nie automatisch) */
function trash_days(): int
{
	return max(0, (int) config('trash_days'));
}

function trash_file(string $id): string
{
	if (!valid_entry_id($id)) {
		throw new HttpError('Ungültige ID.', 400);
	}
	return data_dir('trash') . '/' . $id . '.json';
}

function trash_entries(): array
{
	$entries = [];
	foreach (glob(data_dir('trash') . '/*.json') ?: [] as $file) {
		$entry = read_json_file($file);
		if (is_array($entry) && isset($entry['id'])) {
			$typeKey = (string) ($entry['type'] ?? 'posts');
			$entries[] = normalize_entry($entry, preg_match(TYPE_KEY_PATTERN, $typeKey) ? $typeKey : 'posts');
		}
	}
	usort($entries, function ($a, $b) {
		return strcmp((string) ($b['deletedAt'] ?? ''), (string) ($a['deletedAt'] ?? ''));
	});
	return $entries;
}

/** Entfernt Einträge, die länger als trash_days im Papierkorb liegen. */
function purge_trash(): void
{
	$days = trash_days();
	if ($days === 0) {
		return;
	}
	$limit = time() - $days * 86400;
	foreach (trash_entries() as $entry) {
		$deleted = strtotime((string) ($entry['deletedAt'] ?? '')) ?: 0;
		if ($deleted < $limit) {
			delete_from_trash($entry['id']);
		}
	}
}

function list_trash(): array
{
	purge_trash();
	$days = trash_days();
	return array_map(function (array $entry) use ($days) {
		$deleted = strtotime((string) ($entry['deletedAt'] ?? '')) ?: time();
		return [
			'id' => $entry['id'],
			'type' => $entry['type'],
			'title' => (string) ($entry['title'] ?? ''),
			'slug' => (string) ($entry['slug'] ?? ''),
			'status' => (string) ($entry['status'] ?? 'draft'),
			'excerpt' => (string) ($entry['excerpt'] ?? ''),
			'featuredImage' => (string) ($entry['featuredImage'] ?? ''),
			'updatedAt' => (string) ($entry['updatedAt'] ?? ''),
			'deletedAt' => (string) ($entry['deletedAt'] ?? ''),
			'deletedBy' => (string) ($entry['deletedBy'] ?? ''),
			'purgeAt' => $days === 0 ? null : gmdate('Y-m-d\TH:i:s\Z', $deleted + $days * 86400),
		];
	}, trash_entries());
}

/** Verschiebt einen Eintrag in den Papierkorb und gibt ihn zurück. */
function trash_entry(array $type, string $id, array $user): array
{
	$post = require_entry($type['key'], $id);
	write_json_file(trash_file($id), array_merge($post, [
		'deletedAt' => now_iso(),
		'deletedBy' => $user['name'],
	]));
	if (!@unlink(entry_file($type['key'], $id))) {
		@unlink(trash_file($id));
		throw new HttpError('Eintrag konnte nicht gelöscht werden.', 500);
	}
	if (is_published($post)) {
		mark_content_changed();
	}
	purge_trash();
	return $post;
}

/**
 * Holt einen Eintrag aus dem Papierkorb zurück – in seine Sammlung.
 * Standard: als Entwurf, damit nichts ungeprüft wieder auf der Website landet.
 */
function restore_entry(string $id, array $user, bool $asDraft = true): array
{
	$entry = read_json_file(trash_file($id));
	if (!is_array($entry)) {
		throw new HttpError('Nicht im Papierkorb gefunden.', 404);
	}
	$typeKey = (string) ($entry['type'] ?? 'posts');
	if (!preg_match(TYPE_KEY_PATTERN, $typeKey)) {
		$typeKey = 'posts';
	}
	if (is_file(entry_file($typeKey, $id))) {
		throw new HttpError('Dieser Eintrag existiert bereits.', 409);
	}

	unset($entry['deletedAt'], $entry['deletedBy']);
	$post = normalize_entry($entry, $typeKey);
	if ($asDraft) {
		$post['status'] = 'draft';
	}
	// Die Adresse kann inzwischen ein anderer Eintrag verwenden
	$post['slug'] = unique_slug($typeKey, (string) ($post['slug'] ?? '') ?: slugify((string) ($post['title'] ?? '')), $id);
	$post['updatedAt'] = now_iso();
	$post['updatedBy'] = $user['name'];

	store_entry($post);
	@unlink(trash_file($id));
	if (is_published($post)) {
		mark_content_changed();
	}
	return $post;
}

function delete_from_trash(string $id): void
{
	$file = trash_file($id);
	if (!is_file($file)) {
		throw new HttpError('Nicht im Papierkorb gefunden.', 404);
	}
	if (!@unlink($file)) {
		throw new HttpError('Eintrag konnte nicht gelöscht werden.', 500);
	}
	delete_versions($id);
}

function empty_trash(): int
{
	$count = 0;
	foreach (trash_entries() as $entry) {
		delete_from_trash($entry['id']);
		$count++;
	}
	return $count;
}

// ── Tags ─────────────────────────────────────────────────────────────────────

/** Alle verwendeten Tags einer Sammlung mit Häufigkeit – für Vorschläge beim Tippen */
function all_tags(string $typeKey): array
{
	$counts = [];
	$spellings = [];
	// Älteste Beiträge zuerst: bei Gleichstand gewinnt die ursprüngliche Schreibweise
	foreach (array_reverse(all_entries($typeKey)) as $post) {
		foreach ((array) ($post['tags'] ?? []) as $tag) {
			if (!is_string($tag) || trim($tag) === '') {
				continue;
			}
			$name = trim($tag);
			$key = function_exists('mb_strtolower') ? mb_strtolower($name, 'UTF-8') : strtolower($name);
			$counts[$key] = ($counts[$key] ?? 0) + 1;
			$spellings[$key][$name] = ($spellings[$key][$name] ?? 0) + 1;
		}
	}
	$tags = [];
	foreach ($counts as $key => $count) {
		// häufigste Schreibweise („Verein“ statt „verein“)
		$best = array_keys($spellings[$key], max($spellings[$key]), true)[0];
		$tags[] = ['name' => (string) $best, 'count' => $count];
	}
	usort($tags, function ($a, $b) {
		return $b['count'] <=> $a['count'] ?: strcasecmp($a['name'], $b['name']);
	});
	return $tags;
}
