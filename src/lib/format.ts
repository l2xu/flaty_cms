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
