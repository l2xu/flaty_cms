<?php
/**
 * Flaty CMS – Kern: Konfiguration, Fehlerbehandlung, Hilfsfunktionen.
 */

defined('FLATY') || exit;

const FLATY_VERSION = '2.0.0';
const SAMPLE_PASSWORD = 'bitte-aendern';

error_reporting(E_ALL);
ini_set('display_errors', '0');

/** Fehler mit HTTP-Status, wird als JSON an den Client gegeben. */
class HttpError extends RuntimeException
{
	public int $status;
	public $details;

	public function __construct(string $message, int $status = 400, $details = null)
	{
		parent::__construct($message);
		$this->status = $status;
		$this->details = $details;
	}
}

set_error_handler(function (int $severity, string $message, string $file, int $line): bool {
	if (!(error_reporting() & $severity)) {
		return false;
	}
	// Hinweise/Deprecations nur protokollieren, damit neue PHP-Versionen nichts kaputt machen
	if (in_array($severity, [E_DEPRECATED, E_USER_DEPRECATED, E_NOTICE, E_USER_NOTICE], true)) {
		error_log("[Flaty CMS] {$message} in {$file}:{$line}");
		return true;
	}
	throw new ErrorException($message, 0, $severity, $file, $line);
});

set_exception_handler(function (Throwable $e): void {
	if ($e instanceof HttpError) {
		json_error($e->getMessage(), $e->status, $e->details);
	}
	error_log('[Flaty CMS] ' . $e);
	json_error('Interner Serverfehler. Details stehen im PHP-Fehlerlog.', 500);
});

// ── Konfiguration ────────────────────────────────────────────────────────────

/**
 * Liest config.php einmalig ein und ergänzt Standardwerte.
 * Ohne Schlüssel: gesamte Konfiguration. Mit Schlüssel: einzelner Wert.
 */
function config(?string $key = null)
{
	static $config = null;

	if ($config === null) {
		$file = FLATY_ROOT . '/config.php';
		if (!is_file($file)) {
			throw new HttpError(
				'config.php fehlt. Bitte config.sample.php nach config.php kopieren und anpassen.',
				500
			);
		}
		// Änderungen an config.php sofort übernehmen, auch wenn OPcache die Datei
		// zwischenspeichert (prüft nur das Änderungsdatum, kostet praktisch nichts)
		if (function_exists('opcache_invalidate')) {
			@opcache_invalidate($file);
		}
		$loaded = require $file;
		if (!is_array($loaded)) {
			throw new HttpError('config.php muss ein Array zurückgeben (return [...];).', 500);
		}

		$defaults = [
			'site_name' => '',
			'branding' => [],
			'fields' => [],
			'types' => null,
			'users' => [],
			'session_hours' => 8,
			'content_api_key' => '',
			'public_url' => '',
			'data_dir' => FLATY_ROOT . '/data',
			'max_upload_mb' => 10,
			'image_max_width' => 1500,
			'image_quality' => 85,
			'webhook' => [],
			'trash_days' => 30,
			'max_versions' => 30,
		];
		$config = array_replace($defaults, $loaded);
		$config['webhook'] = array_replace([
			'url' => '',
			'method' => 'POST',
			'secret' => '',
			'headers' => [],
			'body' => null,
			'timeout' => 15,
			'deploy_on_publish' => true,
			'callback_token' => '',
		], is_array($config['webhook']) ? $config['webhook'] : []);
	}

	return $key === null ? $config : ($config[$key] ?? null);
}

// ── Pfade ────────────────────────────────────────────────────────────────────

function data_dir(string $sub = ''): string
{
	$dir = rtrim((string) config('data_dir'), '/\\');
	$path = $sub === '' ? $dir : $dir . '/' . $sub;
	ensure_dir($path);
	return $path;
}

function uploads_dir(): string
{
	$dir = FLATY_ROOT . '/uploads';
	ensure_dir($dir);
	return $dir;
}

function ensure_dir(string $dir): void
{
	if (is_dir($dir)) {
		return;
	}
	if (!@mkdir($dir, 0755, true) && !is_dir($dir)) {
		throw new HttpError("Ordner konnte nicht angelegt werden: {$dir}. Bitte Schreibrechte prüfen.", 500);
	}
}

/** Öffentliche Basis-URL des CMS-Ordners, z. B. https://example.com/cms */
function base_url(): string
{
	$configured = trim((string) config('public_url'));
	if ($configured !== '') {
		return rtrim($configured, '/');
	}
	$scheme = is_https() ? 'https' : 'http';
	$host = $_SERVER['HTTP_HOST'] ?? 'localhost';
	return $scheme . '://' . $host . script_dir();
}

/** Verzeichnis von api.php relativ zur Domain, ohne abschließenden Slash ("" oder "/cms"). */
function script_dir(): string
{
	$dir = str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/api.php'));
	return rtrim($dir, '/');
}

function is_https(): bool
{
	if (!empty($_SERVER['HTTPS']) && strtolower((string) $_SERVER['HTTPS']) !== 'off') {
		return true;
	}
	if (strtolower((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https') {
		return true;
	}
	return (string) ($_SERVER['SERVER_PORT'] ?? '') === '443';
}

// ── HTTP ─────────────────────────────────────────────────────────────────────

function send_json(array $payload, int $status = 200, array $headers = []): void
{
	http_response_code($status);
	header('Content-Type: application/json; charset=utf-8');
	header('Cache-Control: no-store');
	header('X-Content-Type-Options: nosniff');
	foreach ($headers as $name => $value) {
		header("{$name}: {$value}");
	}
	echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PARTIAL_OUTPUT_ON_ERROR);
	exit;
}

function json_ok($data, int $status = 200, array $headers = []): void
{
	send_json(['success' => true, 'data' => $data, 'error' => null], $status, $headers);
}

function json_error(string $message, int $status = 400, $details = null): void
{
	send_json([
		'success' => false,
		'data' => null,
		'error' => ['message' => $message, 'details' => $details],
	], $status);
}

function request_method(): string
{
	return strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
}

function require_method(string $method): void
{
	if (request_method() !== $method) {
		throw new HttpError("Methode nicht erlaubt (erwartet: {$method}).", 405);
	}
}

/** JSON-Body der Anfrage als Array. */
function request_json(): array
{
	$raw = file_get_contents('php://input');
	if ($raw === false || trim($raw) === '') {
		return [];
	}
	$data = json_decode($raw, true);
	if (!is_array($data)) {
		throw new HttpError('Ungültiges JSON im Request.', 400);
	}
	return $data;
}

function query(string $key): string
{
	$value = $_GET[$key] ?? '';
	return is_string($value) ? trim($value) : '';
}

function request_header(string $name): string
{
	$key = 'HTTP_' . strtoupper(str_replace('-', '_', $name));
	if (!empty($_SERVER[$key])) {
		return (string) $_SERVER[$key];
	}
	if (!empty($_SERVER['REDIRECT_' . $key])) {
		return (string) $_SERVER['REDIRECT_' . $key];
	}
	if (function_exists('getallheaders')) {
		foreach (getallheaders() as $header => $value) {
			if (strcasecmp($header, $name) === 0) {
				return (string) $value;
			}
		}
	}
	return '';
}

function client_ip(): string
{
	return (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
}

// ── Dateien ──────────────────────────────────────────────────────────────────

function read_json_file(string $file, $default = null)
{
	if (!is_file($file)) {
		return $default;
	}
	$raw = @file_get_contents($file);
	if ($raw === false) {
		return $default;
	}
	$data = json_decode($raw, true);
	return is_array($data) ? $data : $default;
}

/** Schreibt JSON atomar (temporäre Datei + rename), damit nie halbe Dateien entstehen. */
function write_json_file(string $file, $data): void
{
	$json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
	if ($json === false) {
		throw new HttpError('Daten konnten nicht als JSON gespeichert werden.', 500);
	}
	ensure_dir(dirname($file));
	$tmp = $file . '.' . bin2hex(random_bytes(4)) . '.tmp';
	if (@file_put_contents($tmp, $json . "\n", LOCK_EX) === false) {
		throw new HttpError('Datei konnte nicht geschrieben werden. Bitte Schreibrechte für den data-Ordner prüfen.', 500);
	}
	if (!@rename($tmp, $file)) {
		@unlink($tmp);
		throw new HttpError('Datei konnte nicht gespeichert werden.', 500);
	}
}

// ── Zustand (für „ungespeicherte Änderungen seit letztem Deployment“) ────────

function state_file(): string
{
	return data_dir() . '/state.json';
}

function read_state(): array
{
	return read_json_file(state_file(), []);
}

function update_state(array $changes): void
{
	write_json_file(state_file(), array_replace(read_state(), $changes));
}

/** Merkt sich, dass sich veröffentlichte Inhalte geändert haben (Hinweis „noch nicht auf der Website“). */
function mark_content_changed(): void
{
	update_state(['lastChangeAt' => now_iso()]);
}

// ── Sonstiges ────────────────────────────────────────────────────────────────

function now_iso(): string
{
	return (new DateTimeImmutable('now', new DateTimeZone('UTC')))->format('Y-m-d\TH:i:s.v\Z');
}

function str_length(string $value): int
{
	if (function_exists('mb_strlen')) {
		return mb_strlen($value, 'UTF-8');
	}
	return (int) preg_match_all('/./us', $value);
}

function uuid_v4(): string
{
	$bytes = random_bytes(16);
	$bytes[6] = chr((ord($bytes[6]) & 0x0f) | 0x40);
	$bytes[8] = chr((ord($bytes[8]) & 0x3f) | 0x80);
	return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($bytes), 4));
}

/** URL-tauglicher Slug, deutsche Umlaute werden ausgeschrieben. */
function slugify(string $text): string
{
	$text = strtr($text, [
		'ä' => 'ae', 'ö' => 'oe', 'ü' => 'ue', 'Ä' => 'ae', 'Ö' => 'oe', 'Ü' => 'ue', 'ß' => 'ss',
	]);
	if (function_exists('iconv')) {
		$ascii = @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $text);
		if ($ascii !== false) {
			$text = $ascii;
		}
	}
	$text = strtolower($text);
	$text = preg_replace('/[^a-z0-9]+/', '-', $text) ?? '';
	$text = trim($text, '-');
	return $text === '' ? 'beitrag' : substr($text, 0, 120);
}
