<?php
/**
 * Flaty CMS – White-Labeling: Name, Logo, Farbe, Texte und sichtbare Felder
 * aus config.php (Abschnitte „branding“ und „fields“).
 *
 * Alle Werte werden geprüft, bevor sie an die Oberfläche gehen. Ungültige
 * Angaben werden ignoriert (und im PHP-Fehlerlog vermerkt), statt das CMS
 * lahmzulegen.
 */

defined('FLATY') || exit;

const DEFAULT_LABELS = [
	'post' => 'Beitrag',
	'posts' => 'Beiträge',
	'new_post' => 'Neuer Beitrag',
];

const IMAGE_EXTENSIONS = ['svg', 'png', 'jpg', 'jpeg', 'webp', 'gif'];

const DEFAULT_FIELDS = [
	'slug' => true,
	'tags' => true,
	'featured_image' => true,
	'date' => true,
	'seo' => true,
	'og' => true,
];

function branding_config(): array
{
	$branding = config('branding');
	return is_array($branding) ? $branding : [];
}

/** Anzeigename des CMS (branding.name, sonst das ältere site_name). */
function site_name(): string
{
	$name = trim((string) (branding_config()['name'] ?? ''));
	if ($name === '') {
		$name = trim((string) config('site_name'));
	}
	return $name !== '' ? $name : 'Flaty CMS';
}

function branding_text($value, int $max = 300): ?string
{
	if (!is_string($value)) {
		return null;
	}
	$value = trim($value);
	if ($value === '') {
		return null;
	}
	return function_exists('mb_substr') ? mb_substr($value, 0, $max, 'UTF-8') : substr($value, 0, $max);
}

function branding_url($value): ?string
{
	$value = branding_text($value, 500);
	if ($value === null || !preg_match('#^https?://#i', $value) || filter_var($value, FILTER_VALIDATE_URL) === false) {
		return null;
	}
	return $value;
}

/**
 * Datei im CMS-Ordner (z. B. „branding/logo.svg“) oder absolute URL.
 * Lokale Dateien bekommen ?v=<Änderungszeit>, damit Browser neue Versionen sofort laden.
 */
function branding_asset($value, string $option, array $extensions): ?string
{
	$value = branding_text($value, 500);
	if ($value === null) {
		return null;
	}
	if (preg_match('#^https?://#i', $value)) {
		return branding_url($value);
	}

	$path = ltrim(str_replace('\\', '/', $value), '/');
	$extension = strtolower(pathinfo($path, PATHINFO_EXTENSION));
	$top = strtolower(explode('/', $path)[0]);
	if (
		strpos($path, '..') !== false
		|| !preg_match('#^[A-Za-z0-9._/-]+$#', $path)
		|| !in_array($extension, $extensions, true)
		|| in_array($top, ['core', 'data'], true)
	) {
		error_log("[Flaty CMS] branding.{$option}: ungültiger Pfad „{$value}“ (erlaubt: " . implode(', ', $extensions) . ')');
		return null;
	}
	$file = FLATY_ROOT . '/' . $path;
	if (!is_file($file)) {
		error_log("[Flaty CMS] branding.{$option}: Datei nicht gefunden: {$path}");
		return null;
	}
	return $path . '?v=' . filemtime($file);
}

/** Hex-Farbe (#abc oder #aabbcc) → #aabbcc, sonst null. */
function branding_color($value): ?string
{
	$value = branding_text($value, 20);
	if ($value === null || !preg_match('/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i', $value, $m)) {
		if ($value !== null) {
			error_log("[Flaty CMS] branding.primary_color: „{$value}“ ist keine Hex-Farbe (z. B. #2f6f3e)");
		}
		return null;
	}
	$hex = strtolower($m[1]);
	if (strlen($hex) === 3) {
		$hex = $hex[0] . $hex[0] . $hex[1] . $hex[1] . $hex[2] . $hex[2];
	}
	return '#' . $hex;
}

function branding_support(array $branding): ?array
{
	$support = $branding['support'] ?? null;
	if (!is_array($support)) {
		return null;
	}
	$email = branding_text($support['email'] ?? null, 200);
	$result = array_filter([
		'name' => branding_text($support['name'] ?? null, 100),
		'email' => $email !== null && filter_var($email, FILTER_VALIDATE_EMAIL) ? $email : null,
		'phone' => branding_text($support['phone'] ?? null, 50),
		'url' => branding_url($support['url'] ?? null),
	]);
	return $result ? $result : null;
}

function branding_payload(): array
{
	$branding = branding_config();

	return [
		'name' => site_name(),
		'showName' => ($branding['show_name'] ?? true) !== false,
		'logo' => branding_asset($branding['logo'] ?? null, 'logo', IMAGE_EXTENSIONS),
		'favicon' => branding_asset($branding['favicon'] ?? null, 'favicon', array_merge(IMAGE_EXTENSIONS, ['ico'])),
		'primaryColor' => branding_color($branding['primary_color'] ?? null),
		'customCss' => branding_asset($branding['custom_css'] ?? null, 'custom_css', ['css']),
		'websiteUrl' => branding_url($branding['website_url'] ?? null),
		'welcome' => branding_text($branding['welcome'] ?? null, 500),
		'support' => branding_support($branding),
	];
}

/** Bezeichnungen für Beiträge, z. B. „Meldung“ / „Meldungen“ / „Neue Meldung“. */
function labels_payload(): array
{
	$labels = branding_config()['labels'] ?? [];
	$labels = is_array($labels) ? $labels : [];
	$get = function (string $key) use ($labels): string {
		return branding_text($labels[$key] ?? null, 40) ?? DEFAULT_LABELS[$key];
	};

	return [
		'post' => $get('post'),
		'posts' => $get('posts'),
		'newPost' => $get('new_post'),
	];
}

/** Welche Felder im Beitragsformular sichtbar sind. */
function fields_payload(): array
{
	$fields = config('fields');
	$fields = is_array($fields) ? $fields : [];
	$visible = function (string $key) use ($fields): bool {
		return array_key_exists($key, $fields) ? (bool) $fields[$key] : DEFAULT_FIELDS[$key];
	};

	return [
		'slug' => $visible('slug'),
		'tags' => $visible('tags'),
		'featuredImage' => $visible('featured_image'),
		'date' => $visible('date'),
		'seo' => $visible('seo'),
		'og' => $visible('og'),
	];
}
