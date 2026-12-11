<?php
/**
 * Flaty CMS – „Website aktualisieren“: löst den in config.php hinterlegten Webhook aus.
 *
 * Das CMS baut die Website nicht selbst. Es benachrichtigt nur ein externes System
 * (GitHub Actions, Coolify, Netlify, n8n, …), das die Inhalte über die Content-API
 * abholt, die Website baut und hochlädt.
 */

defined('FLATY') || exit;

const DEPLOY_COOLDOWN_SECONDS = 20;

function deploy_file(): string
{
	return data_dir() . '/deploy.json';
}

function deploy_status(): array
{
	$last = read_json_file(deploy_file());
	$state = read_state();
	$lastChange = (string) ($state['lastChangeAt'] ?? '');
	$lastSuccess = is_array($last) ? (string) ($last['lastSuccessAt'] ?? '') : '';

	return [
		'configured' => trim((string) config('webhook')['url']) !== '',
		'last' => $last,
		'lastChangeAt' => $lastChange !== '' ? $lastChange : null,
		// Gibt es Änderungen, die noch nicht an die Website übergeben wurden?
		'pendingChanges' => $lastChange !== '' && strcmp($lastChange, $lastSuccess) > 0,
	];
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

	$previous = read_json_file(deploy_file(), []);
	$lastAt = strtotime((string) ($previous['at'] ?? '')) ?: 0;
	if (time() - $lastAt < DEPLOY_COOLDOWN_SECONDS) {
		throw new HttpError('Die Aktualisierung wurde gerade erst ausgelöst. Bitte kurz warten.', 429);
	}

	$posts = array_filter(all_posts(), function ($p) {
		return ($p['status'] ?? '') === 'published';
	});

	$payload = $hook['body'] ?? [
		'event' => 'deploy',
		'source' => 'flaty-cms',
		'site' => (string) config('site_name'),
		'timestamp' => now_iso(),
		'triggeredBy' => $user['name'],
		'publishedPosts' => count($posts),
		'contentUrl' => base_url() . '/api.php?action=content',
	];
	$body = is_string($payload) ? $payload : json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

	$headers = [
		'Content-Type' => 'application/json',
		'Accept' => 'application/json',
		'User-Agent' => 'FlatyCMS/' . FLATY_VERSION,
		'X-Flaty-Event' => 'deploy',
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

	$record = [
		'at' => now_iso(),
		'by' => $user['name'],
		'ok' => $ok,
		'status' => $result['status'],
		'error' => $ok ? null : ($result['error'] ?? 'HTTP ' . $result['status']),
		'lastSuccessAt' => $ok ? now_iso() : ($previous['lastSuccessAt'] ?? null),
	];
	write_json_file(deploy_file(), $record);

	if (!$ok) {
		error_log('[Flaty CMS] Webhook fehlgeschlagen: ' . $record['error'] . ' – Antwort: ' . substr($result['body'], 0, 500));
		throw new HttpError('Webhook fehlgeschlagen: ' . $record['error'], 502);
	}

	return deploy_status();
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
