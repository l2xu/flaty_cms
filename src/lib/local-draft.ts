/**
 * Sicherheitskopie ungespeicherter Eingaben im Browser (localStorage).
 * Hilft, wenn der Tab abstürzt, der Akku leer ist oder die Sitzung abläuft –
 * beim nächsten Öffnen bietet das Formular an, den Stand wiederherzustellen.
 */

import type { CreatePostInput } from "@/lib/validation";

const PREFIX = "flaty:draft:";
/** Ältere Kopien werden ignoriert und aufgeräumt */
const MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;

export interface LocalDraft {
	savedAt: string;
	/** updatedAt des Server-Stands, auf dem die Kopie beruht */
	baseUpdatedAt?: string;
	values: CreatePostInput;
}

export function localDraftKey(username: string | undefined, postId: string | undefined) {
	return `${PREFIX}${username ?? "?"}:${postId ?? "neu"}`;
}

export function readLocalDraft(key: string): LocalDraft | null {
	try {
		const raw = localStorage.getItem(key);
		if (!raw) return null;
		const draft = JSON.parse(raw) as LocalDraft;
		if (!draft?.values || Date.now() - new Date(draft.savedAt).getTime() > MAX_AGE_MS) {
			localStorage.removeItem(key);
			return null;
		}
		return draft;
	} catch {
		return null;
	}
}

export function writeLocalDraft(key: string, values: CreatePostInput, baseUpdatedAt?: string) {
	try {
		localStorage.setItem(key, JSON.stringify({ savedAt: new Date().toISOString(), baseUpdatedAt, values }));
	} catch {
		// Speicher voll oder privat – dann eben ohne Sicherheitskopie
	}
}

export function clearLocalDraft(key: string) {
	try {
		localStorage.removeItem(key);
	} catch {
		// ignorieren
	}
}

/** Unterscheidet sich die Kopie inhaltlich vom geladenen Stand? */
export function differsFrom(draft: LocalDraft, values: CreatePostInput): boolean {
	const fields: (keyof CreatePostInput)[] = [
		"title", "slug", "content", "featuredImage", "featuredImageAlt", "tags", "date",
		"metaTitle", "metaDescription", "keywords", "ogTitle", "ogDescription", "ogImage",
	];
	const norm = (value: unknown) => JSON.stringify(value ?? (Array.isArray(value) ? [] : ""));
	return fields.some((field) => {
		const a = draft.values[field];
		const b = values[field];
		const empty = (v: unknown) => v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);
		if (empty(a) && empty(b)) return false;
		return norm(a) !== norm(b);
	});
}
