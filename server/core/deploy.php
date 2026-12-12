<?php
/**
 * Flaty CMS – „Website aktualisieren“: löst den in config.php hinterlegten Webhook aus.
 *
 * Das CMS baut die Website nicht selbst. Es benachrichtigt nur ein externes System
 * (GitHub Actions, Coolify, Netlify, n8n, …), das die Inhalte über die Content-API
 * abholt, die Website baut und hochlädt.
 *
 * Optional meldet der Build über die mitgeschickte callbackUrl zurück, ob er
 * läuft, fertig ist oder fehlgeschlagen ist. Sobald das einmal passiert ist,
 * zeigt die Oberfläche den Build-Status an.
 */

defined('FLATY') || exit;

const DEPLOY_COOLDOWN_SECONDS = 20;

/** Kommt so lange keine Rückmeldung vom Build, gilt der Status als unbekannt. */
const BUILD_TIMEOUT_SECONDS = 1800;

/** Statuswerte, die ein Build zurückmelden kann (inkl. gängiger Schreibweisen anderer Dienste). */
const BUILD_STATUS_ALIASES = [
	'success' => ['success', 'succeeded', 'successful', 'ready', 'done', 'ok', 'completed', 'published', 'live'],
	'failed' => ['failed', 'failure', 'error', 'errored', 'cancelled', 'canceled', 'timed_out'],
	'building' => ['building', 'started', 'running', 'in_progress', 'queued', 'pending', 'enqueued'],
];

function deploy_file(): string
{
	return data_dir() . '/deploy.json';
}

function deploy_record(): array
{
	$record = read_json_file(deploy_file(), []);
	return is_array($record) ? $record : [];
}

function webhook_configured(): bool
{
	return trim((string) config('webhook')['url']) !== '';
}

/** Lösen Veröffentlichen, Zurückziehen und Löschen automatisch ein Website-Update aus? */
function auto_deploy_enabled(): bool
{
	return webhook_configured() && config('webhook')['deploy_on_publish'] !== false;
}

/** Geheimer Schlüssel für die Rückmelde-Adresse (aus config.php oder einmalig erzeugt). */
function deploy_callback_token(): string
{
	$configured = trim((string) config('webhook')['callback_token']);
	if ($configured !== '') {
		return $configured;
	}

	$file = data_dir() . '/secrets.json';
	$secrets = read_json_file($file, []);
	$secrets = is_array($secrets) ? $secrets : [];
	if (!is_string($secrets['deployCallbackToken'] ?? null) || strlen($secrets['deployCallbackToken']) < 32) {
		$secrets['deployCallbackToken'] = bin2hex(random_bytes(24));
		write_json_file($file, $secrets);
	}
	return $secrets['deployCallbackToken'];
}

function deploy_callback_url(string $deployId): string
{
	return base_url() . '/api.php?action=deploy-callback&token=' . rawurlencode(deploy_callback_token())
		. '&deploy=' . rawurlencode($deployId);
}

/**
 * none      – noch nie ausgelöst
 * error     – der Webhook selbst ist fehlgeschlagen
 * triggered – ausgelöst, der Build meldet sich nicht zurück
 * building  – ausgelöst, Rückmeldung „fertig“ steht noch aus
 * unknown   – zu lange keine Rückmeldung
 * success / failed – Rückmeldung vom Build
 */
function deploy_state(array $record): string
{
	if (empty($record['at'])) {
		return 'none';
	}
	$build = $record['build'] ?? null;
	if (is_array($build) && in_array($build['status'] ?? '', ['success', 'failed'], true)) {
		return $build['status'];
	}
	if (empty($record['ok'])) {
		return 'error';
	}
	if (empty($record['tracksBuild'])) {
		return 'triggered';
	}
	$startedAt = strtotime((string) $record['at']) ?: 0;
	return time() - $startedAt > BUILD_TIMEOUT_SECONDS ? 'unknown' : 'building';
}

function deploy_status(): array
{
	$record = deploy_record();
	$state = deploy_state($record);

	// Zeitpunkt, bis zu dem alle Änderungen auf der Website sind (ältere deploy.json: lastSuccessAt)
	$liveAt = $record['liveAt'] ?? ($record['lastSuccessAt'] ?? null);
	// … oder gerade auf dem Weg dorthin sind
	$coveredAt = $state === 'building' ? $record['at'] : $liveAt;
	$lastChange = (string) (read_state()['lastChangeAt'] ?? '');

	return [
		'configured' => webhook_configured(),
		'autoDeploy' => auto_deploy_enabled(),
		'tracksBuild' => !empty($record['callbackSeen']),
		'state' => $state,
		'last' => empty($record['at']) ? null : [
			'id' => $record['id'] ?? null,
			'at' => $record['at'],
			'by' => $record['by'] ?? '',
			'ok' => !empty($record['ok']),
			'error' => $record['error'] ?? null,
			'build' => is_array($record['build'] ?? null) ? $record['build'] : null,
		],
		'liveAt' => $liveAt ?: null,
		'coveredAt' => $coveredAt ?: null,
		'lastChangeAt' => $lastChange !== '' ? $lastChange : null,
		// Gibt es Änderungen an veröffentlichten Inhalten, die noch nicht auf der Website sind?
		'pendingChanges' => $lastChange !== '' && strcmp($lastChange, (string) $coveredAt) > 0,
	];
}

/**
 * Ersetzt {{platzhalter}} in einem eigenen Webhook-Body (Array oder String).
 * In String-Bodys (rohes JSON) werden die Werte JSON-sicher eingesetzt.
 */
function fill_placeholders($value, array $vars, bool $jsonString = false)
{
	if (is_array($value)) {
		foreach ($value as $key => $item) {
			$value[$key] = fill_placeholders($item, $vars, $jsonString);
		}
		return $value;
	}
	if (!is_string($value)) {
		return $value;
	}
	return preg_replace_callback('/\{\{\s*(\w+)\s*\}\}/', function (array $m) use ($vars, $jsonString) {
		if (!array_key_exists($m[1], $vars)) {
			return $m[0];
		}
		$text = (string) $vars[$m[1]];
		return $jsonString ? substr(json_encode($text, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), 1, -1) : $text;
	}, $value);
}

function trigger_deploy(array $user): array
{
	$hook = config('webhook');
	$url = trim((string) $hook['url']);
	if ($url === '') {
		throw new HttpError('Kein Webhook konfiguriert (config.php → webhook → url).', 400);
	}
	if (!preg_match('#^https?://#i', $url)) {
		throw new HttpError('Die Webhook-URL muss mit http:// oder https:// beginnen.', 500);
	}

	$previous = deploy_record();
	$wait = DEPLOY_COOLDOWN_SECONDS - (time() - (strtotime((string) ($previous['at'] ?? '')) ?: 0));
	if ($wait > 0) {
		throw new HttpError('Die Aktualisierung wurde gerade erst ausgelöst. Bitte kurz warten.', 429, ['retryAfter' => $wait]);
	}

	$id = 'd' . (int) floor(microtime(true) * 1000);
	$now = now_iso();
	// Veröffentlichte Einträge aller Sammlungen (publishedPosts: nur Beiträge, wie früher)
	$published = 0;
	$publishedPosts = 0;
	foreach (content_types() as $key => $type) {
		if (!$type['single']) {
			$count = count(array_filter(all_entries($key), 'is_published'));
			$published += $count;
			$publishedPosts += $key === 'posts' ? $count : 0;
		}
	}

	$vars = [
		'site' => site_name(),
		'timestamp' => $now,
		'triggeredBy' => $user['name'],
		'publishedPosts' => $publishedPosts,
		'publishedEntries' => $published,
		'contentUrl' => base_url() . '/api.php?action=content',
		'contentAllUrl' => base_url() . '/api.php?action=content-all',
		'deployId' => $id,
		'callbackUrl' => deploy_callback_url($id),
	];

	if ($hook['body'] === null || $hook['body'] === '') {
		$body = json_encode(['event' => 'deploy', 'source' => 'flaty-cms'] + $vars, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
	} elseif (is_string($hook['body'])) {
		$body = fill_placeholders($hook['body'], $vars, true);
	} else {
		$body = json_encode(fill_placeholders($hook['body'], $vars), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
	}

	$headers = [
		'Content-Type' => 'application/json',
		'Accept' => 'application/json',
		'User-Agent' => 'FlatyCMS/' . FLATY_VERSION,
		'X-Flaty-Event' => 'deploy',
		'X-Flaty-Deploy-Id' => $id,
	];
	if ((string) $hook['secret'] !== '') {
		$headers['X-Flaty-Signature'] = 'sha256=' . hash_hmac('sha256', (string) $body, (string) $hook['secret']);
	}
	foreach ((array) $hook['headers'] as $name => $value) {
		$headers[(string) $name] = (string) $value;
	}

	$method = strtoupper((string) $hook['method']) ?: 'POST';
	$result = http_request($method, $url, $headers, $method === 'GET' ? null : (string) $body, (int) $hook['timeout']);
	$ok = $result['error'] === null && $result['status'] >= 200 && $result['status'] < 300;

	// Meldet sich der Build zurück, gilt eine Änderung erst nach „success“ als online
	$tracksBuild = !empty($previous['callbackSeen']);
	$previousLiveAt = $previous['liveAt'] ?? ($previous['lastSuccessAt'] ?? null);

	$record = [
		'id' => $id,
		'at' => $now,
		'by' => $user['name'],
		'ok' => $ok,
		'httpStatus' => $result['status'],
		'error' => $ok ? null : ($result['error'] ?? 'HTTP ' . $result['status']),
		'build' => null,
		'callbackSeen' => $tracksBuild,
		'tracksBuild' => $tracksBuild,
		'previousLiveAt' => $previousLiveAt,
		'liveAt' => $ok && !$tracksBuild ? $now : $previousLiveAt,
	];
	write_json_file(deploy_file(), $record);

	if (!$ok) {
		error_log('[Flaty CMS] Webhook fehlgeschlagen: ' . $record['error'] . ' – Antwort: ' . substr($result['body'], 0, 500));
		throw new HttpError('Webhook fehlgeschlagen: ' . $record['error'], 502);
	}

	return deploy_status();
}

/**
 * Website-Update nach Veröffentlichen, Zurückziehen oder Löschen.
 * Wirft nie: Der Inhalt ist zu diesem Zeitpunkt schon gespeichert.
 *
 * @return array{status:string, message?:string, retryAfter?:int}
 */
function auto_deploy(array $user): array
{
	if (!webhook_configured()) {
		return ['status' => 'off'];
	}
	if (!auto_deploy_enabled()) {
		return ['status' => 'disabled'];
	}
	try {
		trigger_deploy($user);
		return ['status' => 'started'];
	} catch (HttpError $e) {
		if ($e->status === 429) {
			return ['status' => 'cooldown', 'retryAfter' => (int) ($e->details['retryAfter'] ?? DEPLOY_COOLDOWN_SECONDS)];
		}
		return ['status' => 'failed', 'message' => $e->getMessage()];
	}
}

/**
 * Rückmeldung vom Build: api.php?action=deploy-callback&token=…&deploy=…
 * Parameter als JSON, Formular oder Query: status (oder state/conclusion), message, url.
 */
function handle_deploy_callback(): array
{
	$raw = (string) file_get_contents('php://input');
	$body = json_decode($raw, true);
	$params = array_merge($_GET, is_array($body) ? $body : $_POST);
	$param = function (array $keys) use ($params): ?string {
		foreach ($keys as $key) {
			if (isset($params[$key]) && is_scalar($params[$key]) && trim((string) $params[$key]) !== '') {
				return trim((string) $params[$key]);
			}
		}
		return null;
	};

	$token = $param(['token']) ?? request_header('X-Flaty-Token');
	if ($token === '' || !hash_equals(deploy_callback_token(), $token)) {
		throw new HttpError('Ungültiges Token.', 403);
	}

	$given = strtolower((string) $param(['status', 'state', 'conclusion', 'result']));
	$status = null;
	foreach (BUILD_STATUS_ALIASES as $canonical => $aliases) {
		if (in_array($given, $aliases, true)) {
			$status = $canonical;
			break;
		}
	}
	if ($status === null) {
		throw new HttpError("Unbekannter Status „{$given}“. Erlaubt: success, failed, building.", 422);
	}

	$record = deploy_record();
	if (empty($record['at'])) {
		return ['received' => true, 'ignored' => true, 'reason' => 'Es wurde noch kein Website-Update ausgelöst.'];
	}
	$deployId = $param(['deploy', 'deployId', 'deploy_id']);
	if ($deployId !== null && $deployId !== ($record['id'] ?? null)) {
		return ['received' => true, 'ignored' => true, 'reason' => 'Veraltet: Inzwischen wurde ein neueres Website-Update ausgelöst.'];
	}
	$current = $record['build']['status'] ?? null;
	if ($status === 'building' && in_array($current, ['success', 'failed'], true)) {
		return ['received' => true, 'ignored' => true, 'reason' => 'Der Build ist bereits abgeschlossen.'];
	}

	$record['build'] = array_filter([
		'status' => $status,
		'at' => now_iso(),
		'message' => branding_text($param(['message', 'error', 'description']), 500),
		'url' => branding_url($param(['url', 'log_url', 'logUrl', 'target_url', 'deploy_url'])),
	], function ($v) {
		return $v !== null;
	});
	// Der Build läuft also – auch wenn die Webhook-Antwort z. B. in einen Timeout lief
	$record['ok'] = true;
	$record['error'] = null;
	$record['callbackSeen'] = true;
	$record['tracksBuild'] = true;

	if ($status === 'success') {
		$record['liveAt'] = $record['at'];
	} elseif ($status === 'failed' && ($record['liveAt'] ?? null) === $record['at']) {
		$record['liveAt'] = $record['previousLiveAt'] ?? null;
	}

	write_json_file(deploy_file(), $record);
	return ['received' => true, 'status' => $status];
}

/**
 * Minimaler HTTP-Client: cURL, falls vorhanden, sonst PHP-Streams.
 * @return array{status:int, body:string, error:?string}
 */
function http_request(string $method, string $url, array $headers, ?string $body, int $timeout): array
{
	$headerLines = [];
	foreach ($headers as $name => $value) {
		$headerLines[] = "{$name}: {$value}";
	}
	$timeout = max(3, $timeout);

	if (function_exists('curl_init')) {
		$ch = curl_init($url);
		curl_setopt_array($ch, [
			CURLOPT_CUSTOMREQUEST => $method,
			CURLOPT_HTTPHEADER => $headerLines,
			CURLOPT_RETURNTRANSFER => true,
			CURLOPT_FOLLOWLOCATION => true,
			CURLOPT_MAXREDIRS => 3,
			CURLOPT_CONNECTTIMEOUT => min(10, $timeout),
			CURLOPT_TIMEOUT => $timeout,
		]);
		if ($body !== null) {
			curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
		}
		$response = curl_exec($ch);
		$error = $response === false ? curl_error($ch) : null;
		$status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
		return ['status' => $status, 'body' => is_string($response) ? $response : '', 'error' => $error ?: null];
	}

	$context = stream_context_create([
		'http' => [
			'method' => $method,
			'header' => implode("\r\n", $headerLines),
			'content' => $body ?? '',
			'timeout' => $timeout,
			'ignore_errors' => true,
		],
	]);
	$response = @file_get_contents($url, false, $context);
	$status = 0;
	foreach ($http_response_header ?? [] as $line) {
		if (preg_match('#^HTTP/\S+\s+(\d{3})#', $line, $m)) {
			$status = (int) $m[1];
		}
	}
	if ($response === false && $status === 0) {
		return ['status' => 0, 'body' => '', 'error' => 'Server nicht erreichbar'];
	}
	return ['status' => $status, 'body' => (string) $response, 'error' => null];
}
