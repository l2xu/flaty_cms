/**
 * Inhaltstypen aus config.php („types“), geliefert von api.php?action=session.
 * Sammlungen (z. B. Beiträge, Team) haben viele Einträge, einzelne Inhalte
 * (z. B. Öffnungszeiten) genau einen.
 */
import type { LucideIcon } from "lucide-react";
import {
	Award,
	BookOpen,
	Briefcase,
	Building2,
	Calendar,
	Camera,
	Car,
	Clock,
	Euro,
	File,
	FileText,
	Folder,
	Globe,
	GraduationCap,
	Handshake,
	Heart,
	House,
	Image,
	Images,
	Info,
	LayoutGrid,
	Leaf,
	Link,
	List,
	Mail,
	MapPin,
	Megaphone,
	MessageSquare,
	Music,
	Newspaper,
	Package,
	Phone,
	Quote,
	ShoppingBag,
	Star,
	Tag,
	Ticket,
	Trophy,
	User,
	Users,
	Utensils,
	Wrench,
} from "lucide-react";

export type FieldType =
	| "text"
	| "textarea"
	| "richtext"
	| "number"
	| "date"
	| "datetime"
	| "time"
	| "url"
	| "email"
	| "tel"
	| "select"
	| "toggle"
	| "image"
	| "gallery"
	| "file"
	| "tags"
	| "list";

export interface FieldOption {
	value: string;
	label: string;
}

export interface FieldDef {
	key: string;
	type: FieldType;
	label: string;
	help: string | null;
	placeholder: string | null;
	required: boolean;
	width: "full" | "half";
	/** Zeichen (Text), Wert (Zahl) oder Anzahl (Galerie, Tags, Liste) */
	max?: number | null;
	min?: number | null;
	step?: number | null;
	options?: FieldOption[];
	multiple?: boolean;
	/** Unterfelder einer Liste */
	fields?: FieldDef[];
	/** Beschriftung „Zeile hinzufügen“ einer Liste */
	add?: string;
	default?: unknown;
}

export interface StandardField {
	label: string;
	help: string | null;
	/** nur beim Inhalt */
	required?: boolean;
}

export type StandardKey = "slug" | "date" | "tags" | "featuredImage" | "content" | "seo" | "og";

export interface ContentType {
	key: string;
	/** Mehrzahl bzw. Name in der Navigation, z. B. „Team“ */
	label: string;
	/** Einzahl, z. B. „Person“ */
	singular: string;
	/** Mehrzahl, z. B. „Personen“ (ohne Angabe wie label) */
	plural: string;
	/** z. B. „Neue Person“ */
	newLabel: string;
	icon: string;
	/** true = einzelner Inhalt ohne Liste, z. B. Öffnungszeiten */
	single: boolean;
	title: { label: string; help: string | null; placeholder: string | null };
	/** Eingebaute Felder, die dieser Typ verwendet */
	standard: Partial<Record<StandardKey, StandardField>>;
	fields: FieldDef[];
	/** newest | oldest | title | manual | <feld> | -<feld> (bei einzelnen Inhalten null) */
	sort: string | null;
}

/** Fallback, solange die Sitzung nicht geladen ist: Beiträge wie früher */
export const DEFAULT_TYPES: ContentType[] = [
	{
		key: "posts",
		label: "Beiträge",
		singular: "Beitrag",
		plural: "Beiträge",
		newLabel: "Neuer Beitrag",
		icon: "file-text",
		single: false,
		title: { label: "Titel", help: null, placeholder: null },
		standard: {
			content: { label: "Inhalt", help: null, required: true },
			slug: { label: "Slug (URL)", help: null },
			date: { label: "Datum", help: "Datum, das auf der Website angezeigt wird" },
			tags: { label: "Tags", help: "Vorhandene Tags werden beim Tippen vorgeschlagen" },
			featuredImage: { label: "Titelbild", help: "Wird z. B. in Übersichten als Vorschaubild verwendet" },
			seo: { label: "SEO", help: null },
			og: { label: "Social Media", help: null },
		},
		fields: [],
		sort: "newest",
	},
];

const ICONS: Record<string, LucideIcon> = {
	"file-text": FileText,
	file: File,
	folder: Folder,
	newspaper: Newspaper,
	users: Users,
	user: User,
	calendar: Calendar,
	clock: Clock,
	briefcase: Briefcase,
	star: Star,
	image: Image,
	images: Images,
	"map-pin": MapPin,
	phone: Phone,
	mail: Mail,
	house: House,
	tag: Tag,
	"book-open": BookOpen,
	award: Award,
	utensils: Utensils,
	"shopping-bag": ShoppingBag,
	info: Info,
	heart: Heart,
	megaphone: Megaphone,
	"message-square": MessageSquare,
	building: Building2,
	"graduation-cap": GraduationCap,
	trophy: Trophy,
	music: Music,
	car: Car,
	wrench: Wrench,
	leaf: Leaf,
	list: List,
	quote: Quote,
	package: Package,
	ticket: Ticket,
	camera: Camera,
	handshake: Handshake,
	euro: Euro,
	globe: Globe,
	link: Link,
	"layout-grid": LayoutGrid,
};

export function typeIcon(name: string): LucideIcon {
	return ICONS[name] ?? FileText;
}

export function typePath(typeKey: string) {
	return `/${typeKey}`;
}

export function entryPath(typeKey: string, id: string) {
	return `/${typeKey}/${id}`;
}

export function newEntryPath(typeKey: string) {
	return `/${typeKey}/new`;
}

/** Eigene Felder, deren Wert sich als kurzer Text in Listen zeigen lässt */
const SUMMARY_TYPES: FieldType[] = ["text", "select", "date", "datetime", "time", "email", "tel", "number"];

/** Vorschaubild eines Eintrags: Titelbild oder erstes Bild aus eigenen Feldern */
export function previewImage(type: ContentType, entry: { featuredImage?: string; fields?: Record<string, unknown> }): string {
	if (entry.featuredImage) return entry.featuredImage;
	for (const field of type.fields) {
		const value = entry.fields?.[field.key];
		if (field.type === "image" && isImageValue(value)) return value.src;
		if (field.type === "gallery" && Array.isArray(value) && isImageValue(value[0])) return value[0].src;
	}
	return "";
}

/** Kurze eigene Felder mit Wert für Karten und Tabelle, z. B. „Funktion: Trainerin“ */
export function summaryFields(type: ContentType, entry: { fields?: Record<string, unknown> }, limit = 2) {
	const result: { field: FieldDef; text: string }[] = [];
	for (const field of type.fields) {
		if (result.length >= limit) break;
		if (!SUMMARY_TYPES.includes(field.type)) continue;
		const text = formatFieldValue(field, entry.fields?.[field.key]);
		if (text) result.push({ field, text });
	}
	return result;
}

/** Erstes kurzes eigenes Feld des Typs (Spalte in der Tabelle) */
export function summaryColumn(type: ContentType): FieldDef | undefined {
	return type.fields.find((field) => SUMMARY_TYPES.includes(field.type));
}

export function isImageValue(value: unknown): value is { src: string; alt?: string } {
	return !!value && typeof value === "object" && typeof (value as { src?: unknown }).src === "string" && !!(value as { src: string }).src;
}

/** Wert eines Felds als Text für Listen und Versionen */
export function formatFieldValue(field: FieldDef, value: unknown): string {
	if (value === undefined || value === null || value === "") return "";
	switch (field.type) {
		case "select": {
			const values = Array.isArray(value) ? value : [value];
			return values
				.map((v) => field.options?.find((o) => o.value === v)?.label ?? String(v))
				.join(", ");
		}
		case "toggle":
			return value ? "Ja" : "Nein";
		case "date":
			return formatDateValue(String(value));
		case "datetime": {
			const [date, time] = String(value).split("T");
			return `${formatDateValue(date)}${time ? `, ${time} Uhr` : ""}`;
		}
		case "time":
			return `${value} Uhr`;
		case "number":
			return Number(value).toLocaleString("de-DE");
		case "richtext":
			return String(value).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
		case "image":
			return isImageValue(value) ? value.alt || fileName(value.src) : "";
		case "gallery":
			return Array.isArray(value) ? `${value.length} ${value.length === 1 ? "Bild" : "Bilder"}` : "";
		case "file":
			return fileName(String(value));
		case "tags":
			return Array.isArray(value) ? value.join(", ") : "";
		case "list":
			return Array.isArray(value) ? `${value.length} ${value.length === 1 ? "Zeile" : "Zeilen"}` : "";
		default:
			return String(value);
	}
}

function formatDateValue(value: string) {
	const [y, m, d] = value.split("-");
	return y && m && d ? `${Number(d)}.${Number(m)}.${y}` : value;
}

/** uploads/1700000000-flyer.pdf → flyer.pdf */
export function fileName(path: string) {
	return path.split("/").pop()?.replace(/^\d{10,}-/, "") ?? path;
}
