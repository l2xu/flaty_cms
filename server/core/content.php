<?php
/**
 * Flaty CMS – öffentliche, schreibgeschützte Content-API für den Website-Build.
 *
 *   GET api.php?action=content                 → alle veröffentlichten Beiträge
 *   GET api.php?action=content&limit=10&offset=0
 *   GET api.php?action=content&slug=mein-beitrag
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
function absolutize_media(array $post): array
{
	$base = base_url() . '/';
	foreach (['featuredImage', 'ogImage'] as $field) {
		if (isset($post[$field]) && is_string($post[$field]) && strpos($post[$field], 'uploads/') === 0) {
			$post[$field] = $base . $post[$field];
		}
	}
	if (isset($post['content']) && is_string($post['content'])) {
		$post['content'] = preg_replace('/(\s(?:src|href)=")uploads\//i', '$1' . $base . 'uploads/', $post['content']) ?? $post['content'];
	}
	return $post;
}

function published_posts(): array
{
	$posts = array_values(array_filter(all_posts(), function ($post) {
		return ($post['status'] ?? '') === 'published';
	}));
	usort($posts, function ($a, $b) {
		$da = (string) (($a['date'] ?? '') ?: ($a['publishedAt'] ?? ''));
		$db = (string) (($b['date'] ?? '') ?: ($b['publishedAt'] ?? ''));
		return strcmp($db, $da);
	});
	return array_map(function (array $post) {
		unset($post['updatedBy']); // intern: wer zuletzt gespeichert hat
		return absolutize_media($post);
	}, $posts);
}

function handle_content_api(): void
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

	$slug = query('slug');
	if ($slug !== '') {
		foreach (published_posts() as $post) {
			if (($post['slug'] ?? '') === $slug) {
				json_ok($post, 200, cors_headers());
			}
		}
		throw new HttpError('Beitrag nicht gefunden.', 404);
	}

	$limit = query('limit');
	$offset = query('offset');
	if ($limit !== '' && (!ctype_digit($limit) || (int) $limit < 1 || (int) $limit > 1000)) {
		throw new HttpError('Ungültiger limit-Parameter (1–1000).', 400);
	}
	if ($offset !== '' && !ctype_digit($offset)) {
		throw new HttpError('Ungültiger offset-Parameter.', 400);
	}

	$posts = published_posts();
	$total = count($posts);
	$offsetValue = (int) $offset;
	$limitValue = $limit === '' ? $total : (int) $limit;

	json_ok([
		'posts' => array_slice($posts, $offsetValue, $limitValue),
		'total' => $total,
		'limit' => $limitValue,
		'offset' => $offsetValue,
		'baseUrl' => base_url(),
		'generatedAt' => now_iso(),
	], 200, cors_headers());
}
