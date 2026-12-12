<?php
/**
 * Flaty CMS – Anmeldung über die Benutzer aus config.php.
 *
 * - PHP-Sessions, gespeichert in data/sessions (unabhängig von Server-Defaults)
 * - CSRF-Token für alle schreibenden Anfragen (Header X-CSRF-Token)
 * - Wird das Passwort in config.php geändert, enden alle Sitzungen des Benutzers
 * - Einfache Sperre nach zu vielen Fehlversuchen pro IP
 */

defined('FLATY') || exit;

const LOGIN_MAX_FAILS = 8;
const LOGIN_WINDOW_SECONDS = 900;

function session_ttl(): int
{
	return max(1, (int) config('session_hours')) * 3600;
}

function start_session(): void
{
	if (session_status() === PHP_SESSION_ACTIVE) {
		return;
	}
	session_save_path(data_dir('sessions'));
	ini_set('session.gc_maxlifetime', (string) session_ttl());
	ini_set('session.gc_probability', '1');
	ini_set('session.gc_divisor', '50');
	ini_set('session.use_strict_mode', '1');
	ini_set('session.use_only_cookies', '1');
	session_name('flatycms');
	session_set_cookie_params([
		'lifetime' => 0,
		'path' => script_dir() . '/',
		'secure' => is_https(),
		'httponly' => true,
		'samesite' => 'Lax',
	]);
	session_start();
}

/** Alle Benutzer aus der Konfiguration, normalisiert. */
function configured_users(): array
{
	$users = [];
	foreach ((array) config('users') as $username => $entry) {
		if (!is_string($username) || $username === '') {
			continue;
		}
		if (is_string($entry)) {
			$entry = ['password' => $entry];
		}
		if (!is_array($entry) || !isset($entry['password']) || (string) $entry['password'] === '') {
			continue;
		}
		$users[$username] = [
			'username' => $username,
			'name' => (string) ($entry['name'] ?? $username),
			'password' => (string) $entry['password'],
		];
	}
	return $users;
}

function password_matches(string $input, string $configured): bool
{
	// Gehashte Passwörter (password_hash) erkennen, sonst Klartext vergleichen.
	if (preg_match('/^\$(2[aby]|argon2i|argon2id)\$/', $configured)) {
		return password_verify($input, $configured);
	}
	return hash_equals($configured, $input);
}

/** Fingerabdruck des konfigurierten Passworts – ändert es sich, wird die Sitzung ungültig. */
function password_fingerprint(string $configured): string
{
	return hash('sha256', 'flaty|' . $configured);
}

function public_user(array $user): array
{
	return ['username' => $user['username'], 'name' => $user['name']];
}

/** Aktueller Benutzer oder null. Schließt die Session nicht. */
function session_user(): ?array
{
	start_session();
	$session = $_SESSION['flaty'] ?? null;
	if (!is_array($session)) {
		return null;
	}

	$users = configured_users();
	$user = $users[$session['username'] ?? ''] ?? null;
	$expired = (time() - (int) ($session['last'] ?? 0)) > session_ttl();

	if ($user === null || $expired || !hash_equals((string) ($session['fp'] ?? ''), password_fingerprint($user['password']))) {
		unset($_SESSION['flaty']);
		return null;
	}

	$_SESSION['flaty']['last'] = time();
	return $user;
}

function csrf_token(): string
{
	return (string) ($_SESSION['flaty']['csrf'] ?? '');
}

/**
 * Bricht mit 401 ab, wenn niemand angemeldet ist.
 * Bei schreibenden Anfragen (POST) wird zusätzlich das CSRF-Token geprüft.
 */
function require_user(): array
{
	$user = session_user();
	if ($user === null) {
		session_write_close();
		throw new HttpError('Nicht angemeldet.', 401);
	}

	if (request_method() !== 'GET') {
		$token = request_header('X-CSRF-Token');
		if ($token === '' || !hash_equals(csrf_token(), $token)) {
			session_write_close();
			throw new HttpError('Sicherheits-Token ungültig. Bitte Seite neu laden.', 403);
		}
	}

	// Session-Datei sofort freigeben, damit parallele Anfragen nicht blockieren.
	session_write_close();
	return $user;
}

function session_payload(?array $user): array
{
	return [
		'user' => $user ? public_user($user) : null,
		'csrf' => $user ? csrf_token() : null,
		'version' => FLATY_VERSION,
		'branding' => branding_payload(),
		'types' => types_payload(),
		// Hinweise zu fehlerhaften Angaben in config.php (nur für Angemeldete)
		'warnings' => $user ? config_warnings() : [],
	];
}

// ── Login / Logout ───────────────────────────────────────────────────────────

function login(string $username, string $password): array
{
	$attemptsFile = data_dir() . '/login-attempts.json';
	$ip = client_ip();
	$attempts = read_json_file($attemptsFile, []);
	$now = time();

	// Alte Einträge verwerfen
	foreach ($attempts as $key => $times) {
		$attempts[$key] = array_values(array_filter((array) $times, function ($t) use ($now) {
			return ($now - (int) $t) < LOGIN_WINDOW_SECONDS;
		}));
		if (!$attempts[$key]) {
			unset($attempts[$key]);
		}
	}

	if (count($attempts[$ip] ?? []) >= LOGIN_MAX_FAILS) {
		throw new HttpError('Zu viele Fehlversuche. Bitte in 15 Minuten erneut versuchen.', 429);
	}

	$users = configured_users();
	if (!$users) {
		throw new HttpError('In config.php ist noch kein Benutzer eingetragen.', 500);
	}

	$user = $users[$username] ?? null;
	$valid = $user !== null && password_matches($password, $user['password']);

	if (!$valid) {
		$attempts[$ip][] = $now;
		write_json_file($attemptsFile, $attempts);
		usleep(600000); // bremst Durchprobieren
		throw new HttpError('Benutzername oder Passwort falsch.', 401);
	}

	if ($user['password'] === SAMPLE_PASSWORD) {
		throw new HttpError('Bitte zuerst in config.php ein eigenes Passwort setzen.', 403);
	}

	unset($attempts[$ip]);
	write_json_file($attemptsFile, $attempts);

	start_session();
	session_regenerate_id(true);
	$_SESSION['flaty'] = [
		'username' => $user['username'],
		'fp' => password_fingerprint($user['password']),
		'csrf' => bin2hex(random_bytes(32)),
		'last' => $now,
	];
	$payload = session_payload($user);
	session_write_close();
	return $payload;
}

function logout(): void
{
	start_session();
	$_SESSION = [];
	$params = session_get_cookie_params();
	setcookie(session_name(), '', [
		'expires' => time() - 3600,
		'path' => $params['path'],
		'secure' => $params['secure'],
		'httponly' => true,
		'samesite' => 'Lax',
	]);
	session_destroy();
}
