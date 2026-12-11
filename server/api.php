<?php
/**
 * Flaty CMS – einziger Einstiegspunkt für alle Anfragen der Oberfläche
 * und der Content-API. Aufruf: api.php?action=<name>
 *
 * Es werden bewusst nur GET und POST verwendet, weil manche Webhoster
 * PUT/PATCH/DELETE blockieren.
 */

declare(strict_types=1);

define('FLATY', true);
define('FLATY_ROOT', __DIR__);

if (PHP_VERSION_ID < 80000) {
	http_response_code(500);
	header('Content-Type: application/json; charset=utf-8');
	echo '{"success":false,"data":null,"error":{"message":"Flaty CMS benötigt PHP 8.0 oder neuer."}}';
	exit;
}

require __DIR__ . '/core/bootstrap.php';
require __DIR__ . '/core/branding.php';
require __DIR__ . '/core/auth.php';
require __DIR__ . '/core/posts.php';
require __DIR__ . '/core/history.php';
require __DIR__ . '/core/media.php';
require __DIR__ . '/core/deploy.php';
require __DIR__ . '/core/content.php';

$action = query('action');

switch ($action) {
	// ── Öffentlich ──────────────────────────────────────────────────────────
	case 'content':
		handle_content_api();
		break;

	case 'session':
		$user = session_user();
		$payload = session_payload($user);
		session_write_close();
		json_ok($payload);
		break;

	case 'login':
		require_method('POST');
		$body = request_json();
		json_ok(login(trim((string) ($body['username'] ?? '')), (string) ($body['password'] ?? '')));
		break;

	case 'deploy-callback':
		// Rückmeldung vom Build (eigenes Token, keine Anmeldung)
		json_ok(handle_deploy_callback());
		break;

	case 'logout':
		require_method('POST');
		logout();
		json_ok(['loggedOut' => true]);
		break;

	// ── Beiträge ────────────────────────────────────────────────────────────
	case 'posts':
		require_user();
		json_ok(all_posts());
		break;

	case 'post':
		require_user();
		json_ok(require_post(query('id')));
		break;

	case 'post-save':
		require_method('POST');
		$user = require_user();
		$id = query('id');
		json_ok($id === '' ? create_post(request_json(), $user) : update_post($id, request_json(), $user, query('snapshot') === '1'), $id === '' ? 201 : 200);
		break;

	// Veröffentlichen bzw. Änderungen an einem veröffentlichten Beitrag übernehmen.
	// Löst (falls eingerichtet) gleich das Website-Update aus.
	case 'post-publish':
		require_method('POST');
		$user = require_user();
		$id = query('id');
		$input = array_merge(request_json(), ['status' => 'published']);
		$post = $id === '' ? create_post($input, $user) : update_post($id, $input, $user, query('snapshot') === '1');
		json_ok(['post' => $post, 'deploy' => auto_deploy($user)], $id === '' ? 201 : 200);
		break;

	// Zurück auf Entwurf: verschwindet mit dem nächsten Website-Update von der Website
	case 'post-unpublish':
		require_method('POST');
		$user = require_user();
		$id = query('id');
		$wasPublished = is_published(require_post($id));
		$post = update_post($id, array_merge(request_json(), ['status' => 'draft']), $user, query('snapshot') === '1');
		json_ok(['post' => $post, 'deploy' => $wasPublished ? auto_deploy($user) : null]);
		break;

	// Löschen = in den Papierkorb legen
	case 'post-delete':
		require_method('POST');
		$user = require_user();
		$id = query('id');
		$deleted = trash_post($id, $user);
		json_ok(['id' => $id, 'trashed' => true, 'deploy' => is_published($deleted) ? auto_deploy($user) : null]);
		break;

	case 'tags':
		require_user();
		json_ok(all_tags());
		break;

	// ── Versionen ───────────────────────────────────────────────────────────
	case 'post-versions':
		require_user();
		require_post(query('id'));
		json_ok(list_versions(query('id')));
		break;

	case 'post-version':
		require_user();
		json_ok(find_version(query('id'), query('version')));
		break;

	// ── Papierkorb ──────────────────────────────────────────────────────────
	case 'trash':
		require_user();
		json_ok(['items' => list_trash(), 'days' => trash_days()]);
		break;

	// Standard: als Entwurf zurückholen; {"keepStatus": true} stellt den alten Status wieder her
	// (für „Rückgängig“ direkt nach dem Löschen)
	case 'trash-restore':
		require_method('POST');
		$user = require_user();
		$body = request_json();
		$post = restore_post(query('id'), $user, empty($body['keepStatus']));
		json_ok(['post' => $post, 'deploy' => is_published($post) ? auto_deploy($user) : null]);
		break;

	case 'trash-delete':
		require_method('POST');
		require_user();
		delete_from_trash(query('id'));
		json_ok(['deleted' => true]);
		break;

	case 'trash-empty':
		require_method('POST');
		require_user();
		json_ok(['deleted' => empty_trash()]);
		break;

	// ── Medien ──────────────────────────────────────────────────────────────
	case 'media':
		require_user();
		$files = list_media();
		json_ok(['files' => $files, 'count' => count($files)]);
		break;

	case 'media-upload':
		require_method('POST');
		require_user();
		json_ok(upload_media(), 201);
		break;

	case 'media-rename':
		require_method('POST');
		require_user();
		$body = request_json();
		json_ok(rename_media(query('file'), trim((string) ($body['newFilename'] ?? ''))));
		break;

	case 'media-delete':
		require_method('POST');
		require_user();
		delete_media(query('file'));
		json_ok(['deleted' => true]);
		break;

	case 'media-usage':
		require_user();
		media_path(query('file'));
		json_ok(['posts' => posts_using_file(query('file'))]);
		break;

	// ── Website aktualisieren ───────────────────────────────────────────────
	case 'deploy-status':
		require_user();
		json_ok(deploy_status());
		break;

	case 'deploy':
		require_method('POST');
		json_ok(trigger_deploy(require_user()));
		break;

	default:
		throw new HttpError('Unbekannte Aktion.', 404);
}
