import { z } from "zod";
import type { ContentType, FieldDef } from "@/lib/content-types";

export const postStatusSchema = z.enum(["draft", "published"]);

/** Bild in eigenen Feldern */
export interface ImageValue {
	src: string;
	alt?: string;
}

/** Werte im Bearbeitungsformular (eingebaute Felder + eigene Felder unter „fields“) */
export interface EntryValues {
	title: string;
	slug?: string;
	content?: string;
	author?: string;
	excerpt?: string;
	status: "draft" | "published";
	featuredImage?: string;
	featuredImageAlt?: string;
	tags?: string[];
	date?: string;
	metaTitle?: string;
	metaDescription?: string;
	keywords?: string[];
	ogTitle?: string;
	ogDescription?: string;
	ogImage?: string;
	metadata?: Record<string, unknown>;
	fields: Record<string, unknown>;
}

/** Steht im HTML des Editors mehr als leere Absätze? (wie html_has_content im Backend) */
export function htmlHasContent(html: string | undefined | null): boolean {
	if (!html) return false;
	if (/<(img|iframe|hr|a)\b/i.test(html)) return true;
	return html.replace(/<[^>]*>/g, "").replace(/&nbsp;| /g, " ").trim() !== "";
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_PATTERN = /^(https?:\/\/\S+|mailto:\S+|tel:[\d+ ()/-]+|\/\S*|#\S*)$/i;

export function isEmptyValue(value: unknown): boolean {
	if (value === undefined || value === null) return true;
	if (typeof value === "string") return value.trim() === "";
	if (Array.isArray(value)) return value.length === 0;
	if (typeof value === "object" && "src" in (value as object)) return !(value as ImageValue).src;
	return false;
}

/** Ist eine Listenzeile komplett leer? Solche Zeilen werden beim Speichern ignoriert. */
export function isEmptyRow(field: FieldDef, row: unknown): boolean {
	if (!row || typeof row !== "object") return true;
	return (field.fields ?? []).every((sub) => isEmptyValue((row as Record<string, unknown>)[sub.key]) || (row as Record<string, unknown>)[sub.key] === false);
}

/** Fehlermeldung für einen Feldwert oder null (entspricht clean_field_value im Backend) */
export function fieldError(field: FieldDef, value: unknown): string | null {
	const empty = field.type === "list"
		? !Array.isArray(value) || value.every((row) => isEmptyRow(field, row))
		: field.type === "richtext"
			? !htmlHasContent(value as string)
			: isEmptyValue(value);
	if (empty) return field.required ? "Pflichtfeld" : null;

	switch (field.type) {
		case "text":
		case "textarea":
		case "tel":
		case "email":
		case "url": {
			const text = String(value).trim();
			if (field.max && text.length > field.max) return `höchstens ${field.max} Zeichen`;
			if (field.type === "email" && !EMAIL.test(text)) return "keine gültige E-Mail-Adresse";
			if (field.type === "url" && !URL_PATTERN.test(text)) return "muss mit https:// beginnen";
			return null;
		}
		case "number": {
			const number = Number(value);
			if (Number.isNaN(number)) return "muss eine Zahl sein";
			if (field.min != null && number < field.min) return `mindestens ${field.min}`;
			if (field.max != null && number > field.max) return `höchstens ${field.max}`;
			return null;
		}
		case "gallery":
		case "tags":
			if (field.max && Array.isArray(value) && value.length > field.max) {
				return `höchstens ${field.max} ${field.type === "gallery" ? "Bilder" : "Einträge"}`;
			}
			return null;
		case "image":
			if (((value as ImageValue).alt ?? "").length > 300) return "Bildbeschreibung zu lang (höchstens 300 Zeichen)";
			return null;
		case "list": {
			const rows = (value as unknown[]).filter((row) => !isEmptyRow(field, row));
			if (field.min && rows.length < field.min) return `mindestens ${field.min} Zeilen`;
			if (field.max && rows.length > field.max) return `höchstens ${field.max} Zeilen`;
			return null;
		}
		default:
			return null;
	}
}

/** Prüft eigene Felder; Listen zeilenweise (Pfad: feld → zeile → unterfeld) */
function checkFields(fields: FieldDef[], values: Record<string, unknown>, ctx: z.RefinementCtx, path: (string | number)[]) {
	for (const field of fields) {
		const value = values?.[field.key];
		const error = fieldError(field, value);
		if (error) {
			ctx.addIssue({ code: "custom", path: [...path, field.key], message: error });
			continue;
		}
		if (field.type === "list" && Array.isArray(value)) {
			value.forEach((row, index) => {
				if (isEmptyRow(field, row)) return;
				checkFields(field.fields ?? [], row as Record<string, unknown>, ctx, [...path, field.key, index]);
			});
		}
	}
}

/** Zod-Schema für das Formular eines Inhaltstyps */
export function buildEntrySchema(type: ContentType) {
	const titleLabel = type.title.label;
	const contentRequired = !!type.standard.content?.required;

	return z.object({
		title: type.single
			? z.string().optional().default("")
			: z.string().trim().min(1, `Bitte „${titleLabel}“ ausfüllen`).max(200, `${titleLabel} zu lang (max. 200 Zeichen)`),
		slug: z.string().max(120, "Slug zu lang (max. 120 Zeichen)").optional(),
		content: contentRequired
			? z.string().refine(htmlHasContent, `Bitte „${type.standard.content?.label ?? "Inhalt"}“ ausfüllen`)
			: z.string().optional(),
		author: z.string().max(100).optional(),
		excerpt: z.string().max(500, "Auszug zu lang (max. 500 Zeichen)").optional(),
		status: postStatusSchema,
		featuredImage: z.string().optional(),
		featuredImageAlt: z.string().max(300, "Alternativtext zu lang (max. 300 Zeichen)").optional(),
		tags: z.array(z.string()).optional(),
		date: z.string().optional(),
		metaTitle: z.string().max(70, "Meta-Titel zu lang (max. 70 Zeichen)").optional(),
		metaDescription: z.string().max(160, "Meta-Description zu lang (max. 160 Zeichen)").optional(),
		keywords: z.array(z.string()).optional(),
		ogTitle: z.string().max(95, "OG-Titel zu lang (max. 95 Zeichen)").optional(),
		ogDescription: z.string().max(200, "OG-Description zu lang (max. 200 Zeichen)").optional(),
		ogImage: z.string().optional(),
		metadata: z.record(z.string(), z.any()).optional(),
		fields: z.record(z.string(), z.any()).superRefine((values, ctx) => checkFields(type.fields, values, ctx, [])),
	});
}

/**
 * Lesbare Liste aller Fehler für die Meldung beim Speichern,
 * z. B. „Funktion: Pflichtfeld · Zeiten, Zeile 2: Tag – Pflichtfeld“.
 */
export function describeErrors(type: ContentType, errors: Record<string, unknown>): string[] {
	const messages: string[] = [];
	const message = (value: unknown) => (value as { message?: string } | undefined)?.message;
	for (const [name, error] of Object.entries(errors)) {
		if (name !== "fields") {
			const text = message(error);
			if (text) messages.push(text);
			continue;
		}
		for (const field of type.fields) {
			const fieldError = (error as Record<string, unknown>)?.[field.key];
			if (!fieldError) continue;
			const text = message(fieldError);
			if (text) {
				messages.push(`${field.label}: ${text}`);
			} else if (Array.isArray(fieldError)) {
				fieldError.forEach((row, index) => {
					for (const sub of field.fields ?? []) {
						const subText = message((row as Record<string, unknown> | undefined)?.[sub.key]);
						if (subText) messages.push(`${field.label}, Zeile ${index + 1}: ${sub.label} – ${subText}`);
					}
				});
			}
		}
	}
	return messages;
}
