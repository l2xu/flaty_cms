<?php
/**
 * Flaty CMS – Medien im Ordner uploads/
 *
 * JPG/PNG/WebP werden (wenn die GD-Erweiterung verfügbar ist) auf die maximale
 * Breite verkleinert und als WebP gespeichert. Klappt das nicht (z. B. zu wenig
 * Arbeitsspeicher), wird das Original unverändert abgelegt.
 */

defined('FLATY') || exit;

const MEDIA_TYPES = [
	'jpg' => 'image/jpeg',
	'jpeg' => 'image/jpeg',
	'png' => 'image/png',
	'webp' => 'image/webp',
	'gif' => 'image/gif',
	'svg' => 'image/svg+xml',
	'pdf' => 'application/pdf',
];

function media_extension(string $filename): string
{
	return strtolower(pathinfo($filename, PATHINFO_EXTENSION));
}

function media_type(string $filename): string
{
	return MEDIA_TYPES[media_extension($filename)] ?? 'application/octet-stream';
}

/** Dateiname ohne Pfadanteile und Sonderzeichen. */
function sanitize_filename(string $name): string
{
	$name = basename(str_replace('\\', '/', $name));
	$name = strtr($name, ['ä' => 'ae', 'ö' => 'oe', 'ü' => 'ue', 'Ä' => 'Ae', 'Ö' => 'Oe', 'Ü' => 'Ue', 'ß' => 'ss']);
	$name = preg_replace('/[^A-Za-z0-9._-]+/', '-', $name) ?? '';
	$name = preg_replace('/\.{2,}/', '.', $name) ?? '';
	$name = preg_replace('/-{2,}/', '-', $name) ?? '';
	return trim($name, '-.');
}

/**
 * Namensteil ohne Endung. Punkte werden ersetzt, damit keine Doppelendungen
 * wie „bild.php.webp“ entstehen (manche Server würden die sonst ausführen).
 */
function media_basename(string $name): string
{
	$name = str_replace('.', '-', sanitize_filename($name));
	$name = preg_replace('/-{2,}/', '-', $name) ?? '';
	return substr(trim($name, '-'), 0, 100);
}

/** Prüft einen vom Client übergebenen Dateinamen und liefert den absoluten Pfad. */
function media_path(string $filename): string
{
	if ($filename === '' || $filename !== basename($filename) || !preg_match('/^[A-Za-z0-9._-]+$/', $filename) || !isset(MEDIA_TYPES[media_extension($filename)])) {
		throw new HttpError('Ungültiger Dateiname.', 400);
	}
	return uploads_dir() . '/' . $filename;
}

function media_info(string $filename): array
{
	$path = uploads_dir() . '/' . $filename;
	$type = media_type($filename);
	$timestamp = preg_match('/^(\d{10,})-/', $filename, $m) ? (int) $m[1] : 0;
	$created = $timestamp > 0 ? (int) floor($timestamp / 1000) : (int) @filemtime($path);

	return [
		'filename' => $filename,
		'url' => 'uploads/' . $filename,
		'size' => (int) @filesize($path),
		'type' => $type,
		'createdAt' => gmdate('Y-m-d\TH:i:s\Z', $created),
		'isImage' => strpos($type, 'image/') === 0,
	];
}

function list_media(): array
{
	$files = [];
	foreach (scandir(uploads_dir()) ?: [] as $name) {
		if ($name[0] === '.' || !isset(MEDIA_TYPES[media_extension($name)]) || !is_file(uploads_dir() . '/' . $name)) {
			continue;
		}
		$files[] = media_info($name);
	}
	usort($files, function ($a, $b) {
		return strcmp($b['createdAt'], $a['createdAt']);
	});
	return $files;
}

// ── Upload ───────────────────────────────────────────────────────────────────

function ini_bytes(string $value): int
{
	$value = trim($value);
	$number = (int) $value;
	switch (strtolower(substr($value, -1))) {
		case 'g':
			return $number * 1024 * 1024 * 1024;
		case 'm':
			return $number * 1024 * 1024;
		case 'k':
			return $number * 1024;
	}
	return $number;
}

function upload_media(): array
{
	$contentLength = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
	$postMax = ini_bytes((string) ini_get('post_max_size'));
	if ($postMax > 0 && $contentLength > $postMax) {
		throw new HttpError('Datei ist größer als vom Server erlaubt (post_max_size = ' . ini_get('post_max_size') . ').', 413);
	}

	$file = $_FILES['file'] ?? null;
	if (!is_array($file) || is_array($file['name'])) {
		throw new HttpError('Keine Datei übermittelt.', 400);
	}

	switch ($file['error']) {
		case UPLOAD_ERR_OK:
			break;
		case UPLOAD_ERR_INI_SIZE:
		case UPLOAD_ERR_FORM_SIZE:
			throw new HttpError('Datei ist größer als vom Server erlaubt (upload_max_filesize = ' . ini_get('upload_max_filesize') . ').', 413);
		case UPLOAD_ERR_PARTIAL:
			throw new HttpError('Upload wurde unterbrochen. Bitte erneut versuchen.', 400);
		default:
			throw new HttpError('Upload fehlgeschlagen (Fehlercode ' . (int) $file['error'] . ').', 500);
	}

	$maxBytes = (int) (((float) config('max_upload_mb')) * 1024 * 1024);
	if ($file['size'] > $maxBytes) {
		throw new HttpError('Datei ist größer als ' . config('max_upload_mb') . ' MB.', 413);
	}

	$original = (string) $file['name'];
	$ext = media_extension($original);
	if (!isset(MEDIA_TYPES[$ext])) {
		throw new HttpError('Dateityp nicht erlaubt. Erlaubt: ' . implode(', ', array_keys(MEDIA_TYPES)), 415);
	}

	$tmp = (string) $file['tmp_name'];
	if (!is_uploaded_file($tmp)) {
		throw new HttpError('Ungültiger Upload.', 400);
	}
	assert_file_content_matches($tmp, $ext);

	$base = media_basename(pathinfo($original, PATHINFO_FILENAME));
	$base = $base === '' ? 'datei' : $base;
	$stamp = (string) (int) floor(microtime(true) * 1000);

	// Bilder verkleinern und nach WebP umwandeln
	if (in_array($ext, ['jpg', 'jpeg', 'png', 'webp'], true)) {
		$webp = convert_to_webp($tmp, $ext);
		if ($webp !== null) {
			$filename = "{$stamp}-{$base}.webp";
			if (@file_put_contents(uploads_dir() . '/' . $filename, $webp, LOCK_EX) === false) {
				throw new HttpError('Datei konnte nicht gespeichert werden. Bitte Schreibrechte für uploads/ prüfen.', 500);
			}
			return media_info($filename);
		}
	}

	$filename = "{$stamp}-{$base}.{$ext}";
	if (!@move_uploaded_file($tmp, uploads_dir() . '/' . $filename)) {
		throw new HttpError('Datei konnte nicht gespeichert werden. Bitte Schreibrechte für uploads/ prüfen.', 500);
	}
	@chmod(uploads_dir() . '/' . $filename, 0644);
	return media_info($filename);
}

/** Stellt sicher, dass der Dateiinhalt zur Endung passt. */
function assert_file_content_matches(string $path, string $ext): void
{
	$head = (string) @file_get_contents($path, false, null, 0, 1024);

	if ($ext === 'pdf') {
		if (strpos($head, '%PDF') !== 0) {
			throw new HttpError('Die Datei ist kein gültiges PDF.', 415);
		}
		return;
	}

	if ($ext === 'svg') {
		$svg = (string) @file_get_contents($path);
		if (stripos($svg, '<svg') === false) {
			throw new HttpError('Die Datei ist kein gültiges SVG.', 415);
		}
		// SVGs mit Skripten oder Event-Handlern werden abgelehnt (XSS-Schutz)
		if (preg_match('/<script|\son[a-z]+\s*=|javascript:|<foreignObject|<iframe|<embed|<object/i', $svg)) {
			throw new HttpError('Dieses SVG enthält Skripte und wird aus Sicherheitsgründen abgelehnt.', 415);
		}
		return;
	}

	$info = @getimagesize($path);
	$expected = MEDIA_TYPES[$ext];
	if ($info === false || ($info['mime'] ?? '') !== $expected) {
		throw new HttpError('Der Dateiinhalt passt nicht zur Endung .' . $ext . '.', 415);
	}
}

/**
 * Verkleinert ein Bild und gibt es als WebP zurück.
 * null = konnte nicht verarbeitet werden, Original verwenden.
 */
function convert_to_webp(string $path, string $ext): ?string
{
	if (!function_exists('imagecreatetruecolor') || !function_exists('imagewebp')) {
		return null;
	}

	$info = @getimagesize($path);
	if ($info === false) {
		return null;
	}
	[$width, $height] = $info;

	// Grobe Speicherabschätzung: ~5 Byte pro Pixel für Quelle + Ziel
	$needed = (int) ($width * $height * 5 * 1.8) + 16 * 1024 * 1024;
	$limit = ini_bytes((string) ini_get('memory_limit'));
	if ($limit > 0 && $needed > $limit - memory_get_usage()) {
		@ini_set('memory_limit', (string) max($limit, $needed + memory_get_usage()));
		$limit = ini_bytes((string) ini_get('memory_limit'));
		if ($limit > 0 && $needed > $limit - memory_get_usage()) {
			return null;
		}
	}

	try {
		switch ($ext) {
			case 'jpg':
			case 'jpeg':
				$source = @imagecreatefromjpeg($path);
				break;
			case 'png':
				$source = @imagecreatefrompng($path);
				break;
			case 'webp':
				$source = function_exists('imagecreatefromwebp') ? @imagecreatefromwebp($path) : false;
				break;
			default:
				$source = false;
		}
		if (!$source) {
			return null;
		}

		if (in_array($ext, ['jpg', 'jpeg'], true)) {
			$source = apply_exif_orientation($source, $path);
		}
		$width = imagesx($source);
		$height = imagesy($source);

		$maxWidth = max(100, (int) config('image_max_width'));
		if ($width > $maxWidth) {
			$newWidth = $maxWidth;
			$newHeight = max(1, (int) round($height * $maxWidth / $width));
			$target = imagecreatetruecolor($newWidth, $newHeight);
			imagealphablending($target, false);
			imagesavealpha($target, true);
			imagefill($target, 0, 0, imagecolorallocatealpha($target, 0, 0, 0, 127));
			imagecopyresampled($target, $source, 0, 0, 0, 0, $newWidth, $newHeight, $width, $height);
			$source = $target;
		} elseif (!imageistruecolor($source)) {
			imagepalettetotruecolor($source);
		}
		imagealphablending($source, false);
		imagesavealpha($source, true);

		ob_start();
		$ok = imagewebp($source, null, max(1, min(100, (int) config('image_quality'))));
		$data = (string) ob_get_clean();

		return $ok && $data !== '' ? $data : null;
	} catch (Throwable $e) {
		error_log('[Flaty CMS] Bildverarbeitung fehlgeschlagen: ' . $e->getMessage());
		return null;
	}
}

/** Dreht Handyfotos anhand der EXIF-Daten richtig herum. */
function apply_exif_orientation($image, string $path)
{
	if (!function_exists('exif_read_data')) {
		return $image;
	}
	$exif = @exif_read_data($path);
	$orientation = (int) ($exif['Orientation'] ?? 1);
	$angle = [3 => 180, 6 => -90, 8 => 90][$orientation] ?? 0;
	if ($angle === 0) {
		return $image;
	}
	$rotated = imagerotate($image, $angle, 0);
	if ($rotated === false) {
		return $image;
	}
	return $rotated;
}

// ── Umbenennen / Löschen ─────────────────────────────────────────────────────

function rename_media(string $filename, string $newName): array
{
	$oldPath = media_path($filename);
	if (!is_file($oldPath)) {
		throw new HttpError('Datei nicht gefunden.', 404);
	}

	// Endung bleibt immer erhalten – Umbenennen in z. B. .php ist so ausgeschlossen.
	$ext = media_extension($filename);
	$newBase = pathinfo($newName, PATHINFO_FILENAME);
	if (strtolower(media_extension($newName)) !== $ext) {
		$newBase = $newName; // Benutzer hat keine (oder eine andere) Endung angegeben
	}
	$newBase = media_basename(preg_replace('/^\d{10,}-/', '', $newBase) ?? '');
	if ($newBase === '') {
		throw new HttpError('Bitte einen gültigen Dateinamen angeben.', 422);
	}

	$prefix = preg_match('/^(\d{10,})-/', $filename, $m) ? $m[1] . '-' : '';
	$final = $prefix . $newBase . '.' . $ext;

	if ($final === $filename) {
		return media_info($filename);
	}
	if (is_file(uploads_dir() . '/' . $final)) {
		throw new HttpError('Eine Datei mit diesem Namen existiert bereits.', 409);
	}
	if (!@rename($oldPath, uploads_dir() . '/' . $final)) {
		throw new HttpError('Datei konnte nicht umbenannt werden.', 500);
	}

	// Neue Dateien sind noch nirgends verwendet; erst geänderte Verweise betreffen die Website
	if (replace_file_references($filename, $final)) {
		mark_content_changed();
	}
	return media_info($final);
}

function delete_media(string $filename): void
{
	$path = media_path($filename);
	if (!is_file($path)) {
		throw new HttpError('Datei nicht gefunden.', 404);
	}
	if (!@unlink($path)) {
		throw new HttpError('Datei konnte nicht gelöscht werden.', 500);
	}
	if (remove_file_references($filename)) {
		mark_content_changed();
	}
}
