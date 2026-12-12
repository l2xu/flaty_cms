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
require __DIR__ . '/core/types.php';
require __DIR__ . '/core/entries.php';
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

	case 'content-all':
		handle_content_all();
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

	// ── Einträge (Sammlungen) ───────────────────────────────────────────────
	// Alle Aktionen nehmen ?type=<inhaltstyp>; ohne Angabe „posts“.
	// Liste in der Reihenfolge des Inhaltstyps ('sort' in config.php)
	case 'posts':
		require_user();
		$type = request_type(false);
		json_ok(sort_entries($type, all_entries($type['key'])));
		break;

	case 'post':
		require_user();
		json_ok(require_entry(request_type(false)['key'], query('id')));
		break;

	case 'post-save':
		require_method('POST');
		$user = require_user();
		$type = request_type(false);
		$id = query('id');
		json_ok($id === '' ? create_entry($type, request_json(), $user) : update_entry($type, $id, request_json(), $user, query('snapshot') === '1'), $id === '' ? 201 : 200);
		break;

	// Veröffentlichen bzw. Änderungen an einem veröffentlichten Eintrag übernehmen.
	// Löst (falls eingerichtet) gleich das Website-Update aus.
	case 'post-publish':
		require_method('POST');
		$user = require_user();
		$type = request_type(false);
		$id = query('id');
		$input = array_merge(request_json(), ['status' => 'published']);
		$post = $id === '' ? create_entry($type, $input, $user) : update_entry($type, $id, $input, $user, query('snapshot') === '1');
		json_ok(['post' => $post, 'deploy' => auto_deploy($user)], $id === '' ? 201 : 200);
		break;

	// Zurück auf Entwurf: verschwindet mit dem nächsten Website-Update von der Website
	case 'post-unpublish':
		require_method('POST');
		$user = require_user();
		$type = request_type(false);
		$id = query('id');
		$wasPublished = is_published(require_entry($type['key'], $id));
		$post = update_entry($type, $id, array_merge(request_json(), ['status' => 'draft']), $user, query('snapshot') === '1');
		json_ok(['post' => $post, 'deploy' => $wasPublished ? auto_deploy($user) : null]);
		break;

	// Löschen = in den Papierkorb legen
	case 'post-delete':
		require_method('POST');
		$user = require_user();
		$id = query('id');
		$deleted = trash_entry(request_type(false), $id, $user);
		json_ok(['id' => $id, 'trashed' => true, 'deploy' => is_published($deleted) ? auto_deploy($user) : null]);
		break;

	// Eigene Reihenfolge ('sort' => 'manual'): {"ids": [...]}
	case 'post-order':
		require_method('POST');
		$user = require_user();
		$ids = request_json()['ids'] ?? null;
		if (!is_array($ids)) {
			throw new HttpError('ids fehlt.', 422);
		}
		$changed = reorder_entries(request_type(false), $ids);
		json_ok(['sorted' => true, 'deploy' => $changed ? auto_deploy($user) : null]);
		break;

	case 'tags':
		require_user();
		json_ok(all_tags(request_type(false)['key']));
		break;

	// ── Einzelne Inhalte (z. B. Öffnungszeiten) ─────────────────────────────
	case 'single':
		require_user();
		json_ok(find_single(request_type(true)));
		break;

	// Speichern = veröffentlichen (einzelne Inhalte haben keine Entwürfe)
	case 'single-save':
		require_method('POST');
		$user = require_user();
		$entry = save_single(request_type(true), request_json(), $user, query('snapshot') === '1');
		json_ok(['post' => $entry, 'deploy' => auto_deploy($user)]);
		break;

	// ── Versionen ───────────────────────────────────────────────────────────
	case 'post-versions':
		require_user();
		$entry = require_any_entry(request_type(null), query('id'));
		json_ok(list_versions($entry['id']));
		break;

	case 'post-version':
		require_user();
		$entry = require_any_entry(request_type(null), query('id'));
		json_ok(find_version($entry['id'], query('version')));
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
		$post = restore_entry(query('id'), $user, empty($body['keepStatus']));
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
		json_ok(['posts' => entries_using_file(query('file'))]);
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
