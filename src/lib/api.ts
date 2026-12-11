/**
 * Kleiner Client für das PHP-Backend (api.php im selben Ordner wie die Oberfläche).
 * Alle Antworten haben die Form { success, data, error }.
 */

const API_URL = "api.php";

/** Wird nach jeder erfolgreichen Änderung an Beiträgen oder Medien ausgelöst. */
export const CONTENT_CHANGED_EVENT = "flaty:content-changed";

let csrfToken = "";
let unauthorizedHandler: (() => void) | null = null;

export function setCsrfToken(token: string | null | undefined) {
	csrfToken = token ?? "";
}

/** Wird aufgerufen, wenn die Sitzung abgelaufen ist (HTTP 401). */
export function onUnauthorized(handler: (() => void) | null) {
	unauthorizedHandler = handler;
}

export class ApiError extends Error {
	status: number;
	details?: unknown;

	constructor(message: string, status: number, details?: unknown) {
		super(message);
		this.name = "ApiError";
		this.status = status;
		this.details = details;
	}
}

interface ApiOptions {
	query?: Record<string, string | undefined>;
	/** JSON-Body – macht die Anfrage zu einem POST */
	body?: unknown;
	/** Datei-Upload – macht die Anfrage zu einem POST */
	form?: FormData;
	/** POST ohne Body erzwingen */
	post?: boolean;
}

export async function api<T>(action: string, options: ApiOptions = {}): Promise<T> {
	const params = new URLSearchParams({ action });
	for (const [key, value] of Object.entries(options.query ?? {})) {
		if (value !== undefined && value !== "") params.set(key, value);
	}

	const isPost = options.post || options.body !== undefined || options.form !== undefined;
	const headers: Record<string, string> = { Accept: "application/json" };
	let body: BodyInit | undefined;

	if (isPost) headers["X-CSRF-Token"] = csrfToken;
	if (options.form) {
		body = options.form;
	} else if (options.body !== undefined) {
		headers["Content-Type"] = "application/json";
		body = JSON.stringify(options.body);
	}

	let response: Response;
	try {
		response = await fetch(`${API_URL}?${params.toString()}`, {
			method: isPost ? "POST" : "GET",
			headers,
			body,
			credentials: "same-origin",
		});
	} catch {
		throw new ApiError("Server nicht erreichbar. Bitte Internetverbindung prüfen.", 0);
	}

	let json: { success?: boolean; data?: T; error?: { message?: string; details?: unknown } } | null = null;
	try {
		json = await response.json();
	} catch {
		// z. B. HTML-Fehlerseite des Webhosters oder einer Firewall (ModSecurity)
		throw new ApiError(
			response.status === 403
				? "Der Server hat die Anfrage blockiert (HTTP 403). Evtl. ist eine Web-Firewall (ModSecurity) aktiv."
				: `Unerwartete Antwort vom Server (HTTP ${response.status}).`,
			response.status,
		);
	}

	if (!response.ok || !json?.success) {
		if (response.status === 401 && action !== "login") unauthorizedHandler?.();
		throw new ApiError(json?.error?.message ?? `Fehler (HTTP ${response.status})`, response.status, json?.error?.details);
	}

	if (isPost && (action.startsWith("post-") || action.startsWith("media-"))) {
		window.dispatchEvent(new Event(CONTENT_CHANGED_EVENT));
	}

	return json.data as T;
}

/** Absolute URL zu einem Pfad wie "uploads/bild.webp" (z. B. zum Kopieren). */
export function absoluteUrl(path: string): string {
	return new URL(path, document.baseURI).href;
}

export function errorMessage(error: unknown, fallback = "Unbekannter Fehler"): string {
	return error instanceof Error ? error.message : fallback;
}
