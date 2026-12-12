<?php
/**
 * Flaty CMS – Inhaltstypen aus config.php (Abschnitt „types“)
 *
 * - Sammlungen mit beliebig vielen Einträgen, z. B. Beiträge, Team, Veranstaltungen
 * - Einzelne Inhalte mit genau einem Eintrag ('single' => true), z. B. Öffnungszeiten
 *
 * Fehlt der Abschnitt, gibt es nur „Beiträge“ – genau wie in älteren Versionen
 * (Bezeichnungen aus branding.labels, sichtbare Felder aus „fields“).
 *
 * Fehlerhafte Angaben legen das CMS nicht lahm: Sie werden übersprungen und
 * angemeldeten Personen als Hinweis angezeigt (und ins PHP-Fehlerlog geschrieben).
 */

defined('FLATY') || exit;

const FIELD_TYPES = [
	'text', 'textarea', 'richtext', 'number', 'date', 'datetime', 'time', 'url', 'email', 'tel',
	'select', 'toggle', 'image', 'gallery', 'file', 'tags', 'list',
];

/** Feldtypen, die innerhalb einer Liste („list“) erlaubt sind */
const LIST_ITEM_TYPES = [
	'text', 'textarea', 'number', 'date', 'datetime', 'time', 'url', 'email', 'tel', 'select', 'toggle', 'image', 'file',
];

/** Feldtypen, nach denen sich eine Sammlung sortieren lässt ('sort' => 'feldname') */
const SORTABLE_FIELD_TYPES = ['text', 'number', 'date', 'datetime', 'time', 'select', 'email', 'tel'];

/** Eingebaute Felder (Schlüssel in config.php → Schlüssel in der Oberfläche) */
const STANDARD_FIELDS = [
	'slug' => 'slug',
	'date' => 'date',
	'tags' => 'tags',
	'featured_image' => 'featuredImage',
	'content' => 'content',
	'seo' => 'seo',
	'og' => 'og',
];

const STANDARD_FIELD_DEFAULTS = [
	'slug' => ['label' => 'Slug (URL)', 'help' => null],
	'date' => ['label' => 'Datum', 'help' => 'Datum, das auf der Website angezeigt wird'],
	'tags' => ['label' => 'Tags', 'help' => 'Vorhandene Tags werden beim Tippen vorgeschlagen'],
	'featured_image' => ['label' => 'Titelbild', 'help' => 'Wird z. B. in Übersichten als Vorschaubild verwendet'],
	'content' => ['label' => 'Inhalt', 'help' => null],
	'seo' => ['label' => 'SEO', 'help' => null],
	'og' => ['label' => 'Social Media', 'help' => null],
];

/** Erlaubte Symbole für die Navigation (Namen wie bei lucide.dev) */
const TYPE_ICONS = [
	'file-text', 'file', 'folder', 'newspaper', 'users', 'user', 'calendar', 'clock', 'briefcase', 'star',
	'image', 'images', 'map-pin', 'phone', 'mail', 'house', 'tag', 'book-open', 'award', 'utensils',
	'shopping-bag', 'info', 'heart', 'megaphone', 'message-square', 'building', 'graduation-cap', 'trophy',
	'music', 'car', 'wrench', 'leaf', 'list', 'quote', 'package', 'ticket', 'camera', 'handshake', 'euro',
	'globe', 'link', 'layout-grid',
];

/** Diese Namen belegt die Oberfläche selbst (#/media, #/trash) */
const RESERVED_TYPE_KEYS = ['media', 'trash'];

const TYPE_KEY_PATTERN = '/^[a-z][a-z0-9_-]{0,39}$/';
const FIELD_KEY_PATTERN = '/^[a-zA-Z][a-zA-Z0-9_]{0,39}$/';

/**
 * Hinweise zu fehlerhaften Angaben in config.php sammeln.
 * Ohne Argument: alle bisherigen Hinweise.
 */
function config_warning(?string $message = null): array
{
	static $warnings = [];
	if ($message !== null && !in_array($message, $warnings, true)) {
		$warnings[] = $message;
		error_log('[Flaty CMS] config.php: ' . $message);
	}
	return $warnings;
}

function config_warnings(): array
{
	content_types(); // Hinweise entstehen beim Einlesen
	return config_warning();
}

/** Alle Inhaltstypen in der Reihenfolge aus config.php: Schlüssel => Definition */
function content_types(): array
{
	static $types = null;
	if ($types !== null) {
		return $types;
	}

	$raw = config('types');
	if ($raw === null || $raw === []) {
		$raw = ['posts' => []];
	} elseif (!is_array($raw)) {
		config_warning('„types“ muss eine Liste von Inhaltstypen sein – es werden nur Beiträge angezeigt.');
		$raw = ['posts' => []];
	}

	$types = [];
	foreach ($raw as $key => $definition) {
		// Kurzform: 'types' => ['posts', 'team' => [...]]
		if (is_int($key) && is_string($definition)) {
			$key = $definition;
			$definition = [];
		}
		if (!is_string($key) || !preg_match(TYPE_KEY_PATTERN, $key)) {
			config_warning("Inhaltstyp „{$key}“: ungültiger Name. Erlaubt sind Kleinbuchstaben, Ziffern, - und _ (z. B. 'team').");
			continue;
		}
		if (in_array($key, RESERVED_TYPE_KEYS, true)) {
			config_warning("Inhaltstyp „{$key}“: Dieser Name ist reserviert, bitte einen anderen wählen.");
			continue;
		}
		if (!is_array($definition)) {
			config_warning("Inhaltstyp „{$key}“: Die Angaben müssen ein Array sein.");
			continue;
		}
		$types[$key] = normalize_type($key, $definition);
	}

	if (!$types) {
		config_warning('Kein gültiger Inhaltstyp in „types“ – es werden nur Beiträge angezeigt.');
		$types = ['posts' => normalize_type('posts', [])];
	}
	return $types;
}

function type_text($value, int $max = 200): ?string
{
	return branding_text($value, $max);
}

function normalize_type(string $key, array $def): array
{
	$isPosts = $key === 'posts';
	$single = !empty($def['single']);
	$where = "Inhaltstyp „{$key}“";

	// Beiträge übernehmen die älteren Bezeichnungen aus branding.labels
	$legacy = $isPosts ? labels_payload() : null;
	$label = type_text($def['label'] ?? null, 40) ?? ($legacy['posts'] ?? ucfirst(str_replace(['_', '-'], ' ', $key)));
	$singular = type_text($def['singular'] ?? null, 40) ?? ($legacy['post'] ?? $label);
	// Mehrzahl für „3 Personen“, falls der Name in der Navigation keine ist (z. B. „Team“)
	$plural = type_text($def['plural'] ?? null, 40) ?? $label;
	$newLabel = type_text($def['new'] ?? null, 40) ?? ($legacy['newPost'] ?? "{$singular} anlegen");

	$icon = $def['icon'] ?? null;
	if ($icon !== null && !in_array($icon, TYPE_ICONS, true)) {
		config_warning("{$where}: unbekanntes Symbol „{$icon}“. Möglich sind: " . implode(', ', TYPE_ICONS) . '.');
		$icon = null;
	}
	$icon = $icon ?? ($isPosts ? 'file-text' : ($single ? 'file' : 'folder'));

	$title = $def['title'] ?? null;
	$titleDef = is_array($title) ? $title : ['label' => $title];

	$fields = normalize_fields($def['fields'] ?? [], $where, false);

	return [
		'key' => $key,
		'label' => $label,
		'singular' => $singular,
		'plural' => $plural,
		'newLabel' => $newLabel,
		'icon' => $icon,
		'single' => $single,
		'title' => [
			'label' => type_text($titleDef['label'] ?? null, 60) ?? 'Titel',
			'help' => type_text($titleDef['help'] ?? null, 500),
			'placeholder' => type_text($titleDef['placeholder'] ?? null, 100),
		],
		'standard' => normalize_standard_fields($def, $isPosts, $single, $where),
		'fields' => $fields,
		'sort' => $single ? null : normalize_sort($def['sort'] ?? 'newest', $fields, $where),
	];
}

/**
 * Eingebaute Felder, z. B. 'standard' => ['slug', 'content' => 'Beschreibung', 'featured_image' => ['label' => 'Foto']].
 * Ohne Angabe: bei Beiträgen alle (abzüglich der in „fields“ ausgeblendeten), sonst keine.
 */
function normalize_standard_fields(array $def, bool $isPosts, bool $single, string $where): array
{
	if (array_key_exists('standard', $def)) {
		$raw = $def['standard'];
		if (!is_array($raw)) {
			config_warning("{$where}: „standard“ muss eine Liste sein, z. B. ['slug', 'content'].");
			$raw = [];
		}
	} elseif ($isPosts) {
		$visible = fields_payload();
		$raw = ['content'];
		foreach (['slug' => 'slug', 'date' => 'date', 'tags' => 'tags', 'featured_image' => 'featuredImage', 'seo' => 'seo', 'og' => 'og'] as $name => $flag) {
			if ($visible[$flag]) {
				$raw[] = $name;
			}
		}
	} else {
		$raw = [];
	}

	$result = [];
	foreach ($raw as $name => $options) {
		if (is_int($name)) {
			$name = $options;
			$options = [];
		}
		if (is_string($options)) {
			$options = ['label' => $options];
		}
		if (!is_string($name) || !isset(STANDARD_FIELDS[$name])) {
			config_warning("{$where}: unbekanntes eingebautes Feld „{$name}“. Möglich sind: " . implode(', ', array_keys(STANDARD_FIELDS)) . '.');
			continue;
		}
		if ($single && in_array($name, ['slug', 'date', 'tags'], true)) {
			config_warning("{$where}: „{$name}“ gibt es nur bei Sammlungen, nicht bei einzelnen Inhalten.");
			continue;
		}
		$options = is_array($options) ? $options : [];
		$field = [
			'label' => type_text($options['label'] ?? null, 60) ?? STANDARD_FIELD_DEFAULTS[$name]['label'],
			'help' => type_text($options['help'] ?? null, 500) ?? STANDARD_FIELD_DEFAULTS[$name]['help'],
		];
		if ($name === 'content') {
			// Bei Beiträgen wie bisher Pflicht, sonst nur auf Wunsch
			$field['required'] = array_key_exists('required', $options) ? (bool) $options['required'] : $isPosts;
		}
		$result[STANDARD_FIELDS[$name]] = $field;
	}
	return $result;
}

function normalize_fields($raw, string $where, bool $inList): array
{
	if (!is_array($raw)) {
		config_warning("{$where}: „fields“ muss eine Liste von Feldern sein.");
		return [];
	}

	$fields = [];
	foreach ($raw as $key => $def) {
		if (!is_string($key) || !preg_match(FIELD_KEY_PATTERN, $key)) {
			config_warning("{$where}: ungültiger Feldname „{$key}“. Erlaubt sind Buchstaben, Ziffern und _ (z. B. 'telefon').");
			continue;
		}
		// Kurzform: 'telefon' => 'tel'
		if (is_string($def)) {
			$def = ['type' => $def];
		}
		if (!is_array($def)) {
			config_warning("{$where}: Feld „{$key}“ muss ein Array sein.");
			continue;
		}
		$type = $def['type'] ?? 'text';
		if (!in_array($type, $inList ? LIST_ITEM_TYPES : FIELD_TYPES, true)) {
			$allowed = implode(', ', $inList ? LIST_ITEM_TYPES : FIELD_TYPES);
			config_warning("{$where}: Feld „{$key}“ hat den unbekannten Typ „{$type}“. Möglich sind: {$allowed}.");
			continue;
		}

		$field = [
			'key' => $key,
			'type' => $type,
			'label' => type_text($def['label'] ?? null, 60) ?? ucfirst(str_replace('_', ' ', $key)),
			'help' => type_text($def['help'] ?? null, 500),
			'placeholder' => type_text($def['placeholder'] ?? null, 100),
			'required' => !empty($def['required']),
			'width' => ($def['width'] ?? '') === 'half' ? 'half' : 'full',
		];

		switch ($type) {
			case 'text':
			case 'url':
			case 'email':
			case 'tel':
				$field['max'] = config_int($def['max'] ?? null, $type === 'url' ? 2000 : 300, 1, 5000);
				break;
			case 'textarea':
				$field['max'] = config_int($def['max'] ?? null, 5000, 1, 50000);
				break;
			case 'number':
				$field['min'] = config_number($def['min'] ?? null);
				$field['max'] = config_number($def['max'] ?? null);
				$field['step'] = config_number($def['step'] ?? null);
				break;
			case 'select':
				$field['options'] = normalize_options($def['options'] ?? null);
				$field['multiple'] = !empty($def['multiple']);
				if (!$field['options']) {
					config_warning("{$where}: Auswahlfeld „{$key}“ braucht 'options', z. B. ['Vorstand', 'Trainer'].");
					continue 2;
				}
				break;
			case 'gallery':
			case 'tags':
				$field['max'] = config_int($def['max'] ?? null, 0, 0, 500) ?: null;
				break;
			case 'list':
				$field['fields'] = normalize_fields($def['fields'] ?? null, "{$where} › {$key}", true);
				$field['min'] = config_int($def['min'] ?? null, 0, 0, 500) ?: null;
				$field['max'] = config_int($def['max'] ?? null, 0, 0, 500) ?: null;
				$field['add'] = type_text($def['add'] ?? null, 40) ?? 'Zeile hinzufügen';
				if (!$field['fields']) {
					config_warning("{$where}: Liste „{$key}“ braucht 'fields' mit mindestens einem Feld.");
					continue 2;
				}
				break;
		}

		if (array_key_exists('default', $def) && in_array($type, ['text', 'textarea', 'number', 'select', 'toggle', 'date', 'time', 'url', 'email', 'tel'], true)) {
			$field['default'] = $def['default'];
		}
		$fields[] = $field;
	}
	return $fields;
}

/** ['a', 'b'] oder ['wert' => 'Anzeige'] → [['value' => …, 'label' => …], …] */
function normalize_options($raw): array
{
	if (!is_array($raw)) {
		return [];
	}
	$isList = array_keys($raw) === range(0, count($raw) - 1);
	$options = [];
	foreach ($raw as $value => $label) {
		$value = $isList ? $label : $value;
		if (!is_scalar($value) || !is_scalar($label) || trim((string) $value) === '') {
			continue;
		}
		$options[] = ['value' => (string) $value, 'label' => (string) $label];
	}
	return $options;
}

function config_int($value, int $default, int $min, int $max): int
{
	if (!is_numeric($value)) {
		return $default;
	}
	return max($min, min($max, (int) $value));
}

function config_number($value)
{
	return is_numeric($value) ? $value + 0 : null;
}

/** 'newest' | 'oldest' | 'title' | 'manual' | '<feld>' (aufsteigend) | '-<feld>' (absteigend) */
function normalize_sort($sort, array $fields, string $where): string
{
	if (!is_string($sort) || $sort === '') {
		return 'newest';
	}
	if (in_array($sort, ['newest', 'oldest', 'title', 'manual'], true)) {
		return $sort;
	}
	$key = ltrim($sort, '-');
	foreach ($fields as $field) {
		if ($field['key'] === $key && in_array($field['type'], SORTABLE_FIELD_TYPES, true)) {
			return $sort;
		}
	}
	config_warning("{$where}: Sortierung „{$sort}“ geht nicht. Möglich sind newest, oldest, title, manual oder ein Feld vom Typ " . implode(', ', SORTABLE_FIELD_TYPES) . '.');
	return 'newest';
}

/** Inhaltstyp aus der Anfrage (?type=…), ohne Angabe „posts“ */
function require_type(string $key, ?bool $single = null): array
{
	$types = content_types();
	if (!isset($types[$key])) {
		throw new HttpError("Den Inhaltstyp „{$key}“ gibt es nicht (config.php → types).", 404);
	}
	$type = $types[$key];
	if ($single === true && !$type['single']) {
		throw new HttpError("„{$type['label']}“ ist eine Sammlung, kein einzelner Inhalt.", 400);
	}
	if ($single === false && $type['single']) {
		throw new HttpError("„{$type['label']}“ ist ein einzelner Inhalt, keine Sammlung.", 400);
	}
	return $type;
}

function request_type(?bool $single = false): array
{
	$key = query('type');
	return require_type($key === '' ? 'posts' : $key, $single);
}

/** Für die Oberfläche: Liste in Konfigurations-Reihenfolge */
function types_payload(): array
{
	return array_values(array_map(function (array $type) {
		// Leeres PHP-Array würde als [] statt {} ankommen
		$type['standard'] = (object) $type['standard'];
		return $type;
	}, content_types()));
}

/** Definition eines eigenen Felds, Schlüssel => Feld */
function fields_by_key(array $fields): array
{
	$map = [];
	foreach ($fields as $field) {
		$map[$field['key']] = $field;
	}
	return $map;
}
