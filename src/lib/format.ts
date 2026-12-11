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
	const time = date.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
	if (date.toDateString() === new Date().toDateString()) return time;
	return `${date.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}, ${time}`;
}
