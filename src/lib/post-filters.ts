import { Post, PostStatus } from "@/types/post";

/**
 * Filter parameters from URL search params
 */
export interface PostFilterParams {
	status?: PostStatus | "all";
	search?: string;
	tags?: string[];
	sort?: "date-desc" | "date-asc" | "title-asc" | "title-desc";
}

/**
 * Filter posts based on search params
 */
export function filterPosts(posts: Post[], params: PostFilterParams): Post[] {
	let filtered = [...posts];

	// Filter by status
	if (params.status && params.status !== "all") {
		filtered = filtered.filter((post) => post.status === params.status);
	}

	// Filter by search (title and excerpt)
	if (params.search && params.search.trim()) {
		const searchLower = params.search.toLowerCase().trim();
		filtered = filtered.filter(
			(post) =>
				post.title.toLowerCase().includes(searchLower) ||
				post.excerpt?.toLowerCase().includes(searchLower),
		);
	}

	// Filter by tags
	if (params.tags && params.tags.length > 0) {
		filtered = filtered.filter((post) =>
			params.tags?.some((tag) => post.tags?.includes(tag)),
		);
	}

	// Sort posts
	const sortBy = params.sort || "date-desc";
	filtered.sort((a, b) => {
		switch (sortBy) {
			case "date-desc":
				return (
					new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
				);
			case "date-asc":
				return (
					new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
				);
			case "title-asc":
				return a.title.localeCompare(b.title);
			case "title-desc":
				return b.title.localeCompare(a.title);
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
	return Array.from(tagSet).sort();
}

/**
 * Parse filter params from URL search params
 */
export function parseFilterParams(
	searchParams: Record<string, string | string[] | undefined>,
): PostFilterParams {
	const params: PostFilterParams = {};

	// Parse status
	if (searchParams.status) {
		const status = Array.isArray(searchParams.status)
			? searchParams.status[0]
			: searchParams.status;
		if (status === "all" || status === "draft" || status === "published") {
			params.status = status;
		}
	}

	// Parse search
	if (searchParams.search) {
		params.search = Array.isArray(searchParams.search)
			? searchParams.search[0]
			: searchParams.search;
	}

	// Parse tags
	if (searchParams.tags) {
		params.tags = Array.isArray(searchParams.tags)
			? searchParams.tags
			: [searchParams.tags];
	}

	// Parse sort
	if (searchParams.sort) {
		const sort = Array.isArray(searchParams.sort)
			? searchParams.sort[0]
			: searchParams.sort;
		if (
			sort === "date-desc" ||
			sort === "date-asc" ||
			sort === "title-asc" ||
			sort === "title-desc"
		) {
			params.sort = sort;
		}
	}

	return params;
}
