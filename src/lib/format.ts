import type { PostStatus } from "@/types/post";

export function formatDate(dateString: string) {
	return new Date(dateString).toLocaleDateString("de-DE", {
		year: "numeric",
		month: "short",
		day: "numeric",
	});
}

export function statusLabel(status: PostStatus) {
	return status === "published" ? "Veröffentlicht" : "Entwurf";
}

/** Uhrzeit, bei älteren Zeitpunkten mit Datum: „18:52“ bzw. „09.12., 18:52“ */
export function formatWhen(iso: string) {
	const date = new Date(iso);
	if (!iso || Number.isNaN(date.getTime())) return "unbekannt";
	const time = date.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
	const now = new Date();
	if (date.toDateString() === now.toDateString()) return time;
	const yesterday = new Date(now);
	yesterday.setDate(now.getDate() - 1);
	if (date.toDateString() === yesterday.toDateString()) return `gestern, ${time}`;
	const day = date.toLocaleDateString("de-DE", {
		day: "2-digit",
		month: "2-digit",
		...(date.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
	});
	return `${day}, ${time}`;
}

/** „in 12 Tagen“ / „morgen“ / „heute“ */
export function daysUntil(iso: string) {
	const days = Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
	if (days <= 0) return "heute";
	if (days === 1) return "morgen";
	return `in ${days} Tagen`;
}
