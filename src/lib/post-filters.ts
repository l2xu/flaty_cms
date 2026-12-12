import type { Post, PostStatus } from "@/types/post";
import { formatFieldValue, type ContentType } from "@/lib/content-types";

/**
 * Sortierung in der Liste. „default“ = Reihenfolge des Inhaltstyps aus config.php
 * (so liefert der Server die Liste schon aus).
 */
export type ListSort = "default" | "date-desc" | "date-asc" | "title-asc" | "title-desc";

const SORTS: ListSort[] = ["default", "date-desc", "date-asc", "title-asc", "title-desc"];

/**
 * Filter parameters from URL search params
 */
export interface PostFilterParams {
	status?: PostStatus | "all";
	search?: string;
	tags?: string[];
	sort?: ListSort;
}

/** Felder, in denen die Suche zusätzlich zu Titel und Auszug sucht */
const SEARCHABLE = ["text", "textarea", "email", "tel", "select", "url", "tags"];

/** Beschriftung der Standard-Sortierung eines Inhaltstyps */
export function defaultSortLabel(type: ContentType): string {
	const sort = type.sort ?? "newest";
	if (sort === "newest") return "Neueste zuerst";
	if (sort === "oldest") return "Älteste zuerst";
	if (sort === "title") return `${type.title.label} A–Z`;
	if (sort === "manual") return "Eigene Reihenfolge";
	const desc = sort.startsWith("-");
	const field = type.fields.find((f) => f.key === sort.replace(/^-/, ""));
	return `${field?.label ?? sort}${desc ? " absteigend" : ""}`;
}

/** Weitere Sortierungen (ohne die, die der Standard schon abdeckt) */
export function sortOptions(type: ContentType): { value: ListSort; label: string }[] {
	const options: { value: ListSort; label: string }[] = [{ value: "default", label: defaultSortLabel(type) }];
	if (type.sort !== "newest") options.push({ value: "date-desc", label: "Neueste zuerst" });
	if (type.sort !== "oldest") options.push({ value: "date-asc", label: "Älteste zuerst" });
	if (type.sort !== "title") options.push({ value: "title-asc", label: `${type.title.label} A–Z` });
	options.push({ value: "title-desc", label: `${type.title.label} Z–A` });
	return options;
}

function searchText(type: ContentType, post: Post): string {
	const parts = [post.title, post.excerpt ?? ""];
	for (const field of type.fields) {
		if (SEARCHABLE.includes(field.type)) parts.push(formatFieldValue(field, post.fields?.[field.key]));
	}
	return parts.join(" ").toLocaleLowerCase("de-DE");
}

/**
 * Filter posts based on search params
 */
export function filterPosts(type: ContentType, posts: Post[], params: PostFilterParams): Post[] {
	let filtered = [...posts];

	// Filter by status
	if (params.status && params.status !== "all") {
		filtered = filtered.filter((post) => post.status === params.status);
	}

	// Suche in Titel, Auszug und kurzen eigenen Feldern (z. B. Funktion, Ort)
	if (params.search && params.search.trim()) {
		const searchLower = params.search.toLocaleLowerCase("de-DE").trim();
		filtered = filtered.filter((post) => searchText(type, post).includes(searchLower));
	}

	// Filter by tags
	if (params.tags && params.tags.length > 0) {
		filtered = filtered.filter((post) => params.tags?.some((tag) => post.tags?.includes(tag)));
	}

	const sortBy = params.sort || "default";
	if (sortBy === "default") return filtered;
	const time = (post: Post) => new Date(post.date || post.createdAt).getTime() || 0;
	filtered.sort((a, b) => {
		switch (sortBy) {
			case "date-desc":
				return time(b) - time(a);
			case "date-asc":
				return time(a) - time(b);
			case "title-asc":
				return a.title.localeCompare(b.title, "de");
			case "title-desc":
				return b.title.localeCompare(a.title, "de");
			default:
				return 0;
		}
	});

	return filtered;
}

/**
 * Get all unique tags from posts
 */
export function getAllTags(posts: Post[]): string[] {
	const tagSet = new Set<string>();
	posts.forEach((post) => {
		post.tags?.forEach((tag) => tagSet.add(tag));
	});
	return Array.from(tagSet).sort((a, b) => a.localeCompare(b, "de"));
}

/**
 * Parse filter params from URL search params
 */
export function parseFilterParams(searchParams: Record<string, string | string[] | undefined>): PostFilterParams {
	const params: PostFilterParams = {};
	const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

	const status = first(searchParams.status);
	if (status === "all" || status === "draft" || status === "published") {
		params.status = status;
	}

	const search = first(searchParams.search);
	if (search) params.search = search;

	if (searchParams.tags) {
		params.tags = Array.isArray(searchParams.tags) ? searchParams.tags : [searchParams.tags];
	}

	const sort = first(searchParams.sort);
	if (sort && SORTS.includes(sort as ListSort)) {
		params.sort = sort as ListSort;
	}

	return params;
}
